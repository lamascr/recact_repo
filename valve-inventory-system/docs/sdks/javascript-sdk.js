/**
 * Valve Inventory API SDK for JavaScript/Node.js
 * @version 2.1.0
 * @author Valve Inventory Team
 * @description Complete SDK for interacting with Valve Inventory API
 */

const https = require('https');
const http = require('http');
const { URL } = require('url');
const EventEmitter = require('events');

/**
 * Main ValveInventory SDK class
 */
class ValveInventory extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.config = {
      apiKey: options.apiKey || process.env.VALVE_API_KEY,
      baseURL: options.baseURL || 'https://api.valve-inventory.com',
      timeout: options.timeout || 30000,
      environment: options.environment || 'production',
      retryAttempts: options.retryAttempts || 3,
      retryDelay: options.retryDelay || 1000,
      enableLogging: options.enableLogging || false,
      compression: options.compression || true,
      ...options
    };

    if (!this.config.apiKey) {
      throw new Error('API key is required. Set apiKey option or VALVE_API_KEY environment variable.');
    }

    this.rateLimiters = new Map();
    this.requestQueue = [];
    this.isProcessing = false;
    
    this.initializeResources();
  }

  /**
   * Initialize API resource classes
   */
  initializeResources() {
    this.products = new ProductsResource(this);
    this.inventory = new InventoryResource(this);
    this.orders = new OrdersResource(this);
    this.categories = new CategoriesResource(this);
    this.suppliers = new SuppliersResource(this);
    this.analytics = new AnalyticsResource(this);
    this.users = new UsersResource(this);
    this.webhooks = new WebhooksResource(this);
  }

  /**
   * Make authenticated API request with retry logic
   */
  async request(options) {
    const requestOptions = {
      method: options.method || 'GET',
      path: options.path,
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'ValveInventory-JS-SDK/2.1.0',
        ...options.headers
      },
      timeout: this.config.timeout
    };

    // Add compression support
    if (this.config.compression) {
      requestOptions.headers['Accept-Encoding'] = 'gzip, deflate, br';
    }

    if (options.body) {
      requestOptions.body = JSON.stringify(options.body);
    }

    return this.executeWithRetry(requestOptions, options.retryAttempts || 0);
  }

  /**
   * Execute request with exponential backoff retry logic
   */
  async executeWithRetry(options, attempt = 0) {
    try {
      const response = await this.makeRequest(options);
      
      // Handle rate limiting
      if (response.statusCode === 429) {
        const retryAfter = parseInt(response.headers['retry-after']) || 60;
        await this.delay(retryAfter * 1000);
        if (attempt < this.config.retryAttempts) {
          return this.executeWithRetry(options, attempt + 1);
        }
      }

      // Parse response
      const data = await this.parseResponse(response);
      
      // Log request if enabled
      if (this.config.enableLogging) {
        this.logRequest(options, response.statusCode);
      }

      return data;

    } catch (error) {
      if (this.config.enableLogging) {
        console.error('API Request failed:', error.message);
      }

      if (attempt < this.config.retryAttempts && this.isRetryableError(error)) {
        const delay = this.config.retryDelay * Math.pow(2, attempt);
        await this.delay(delay);
        return this.executeWithRetry(options, attempt + 1);
      }

      throw this.enhanceError(error);
    }
  }

  /**
   * Make HTTP request
   */
  makeRequest(options) {
    return new Promise((resolve, reject) => {
      const url = new URL(options.path, this.config.baseURL);
      const isHttps = url.protocol === 'https:';
      const client = isHttps ? https : http;

      const reqOptions = {
        ...options,
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search
      };

      const req = client.request(reqOptions, (res) => {
        // Handle compression
        if (res.headers['content-encoding'] === 'gzip') {
          const zlib = require('zlib');
          const gunzip = zlib.createGunzip();
          res.pipe(gunzip);
          gunzip.on('data', (chunk) => {
            // Handle streaming data
          });
          gunzip.on('end', () => {
            resolve(res);
          });
          gunzip.on('error', reject);
        } else {
          resolve(res);
        }
      });

      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });

      if (options.body) {
        req.write(options.body);
      }

      req.end();
    });
  }

  /**
   * Parse HTTP response
   */
  async parseResponse(response) {
    return new Promise((resolve, reject) => {
      let data = '';
      
      response.on('data', (chunk) => {
        data += chunk;
      });

      response.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          parsed._meta = {
            statusCode: response.statusCode,
            headers: response.headers,
            timestamp: new Date().toISOString()
          };
          resolve(parsed);
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error.message}`));
        }
      });
    });
  }

  /**
   * Check if error is retryable
   */
  isRetryableError(error) {
    const retryableErrors = [
      'ECONNRESET',
      'ENOTFOUND',
      'ECONNREFUSED',
      'ETIMEDOUT',
      'EAI_AGAIN',
      'timeout'
    ];
    
    return retryableErrors.some(code => error.message.includes(code));
  }

  /**
   * Enhance error with additional context
   */
  enhanceError(error) {
    if (error.name === 'Error') {
      error.name = 'ValveInventoryError';
    }
    
    return error;
  }

  /**
   * Utility method for delays
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Log request details
   */
  logRequest(options, statusCode) {
    console.log(`[${new Date().toISOString()}] ${options.method} ${options.path} - ${statusCode}`);
  }

  /**
   * Validate configuration
   */
  validateConfig() {
    const required = ['apiKey'];
    const missing = required.filter(key => !this.config[key]);
    
    if (missing.length > 0) {
      throw new Error(`Missing required configuration: ${missing.join(', ')}`);
    }
  }

  /**
   * Health check
   */
  async healthCheck() {
    return this.request({
      path: '/health',
      method: 'GET'
    });
  }

  /**
   * Get API usage statistics
   */
  async getUsage(options = {}) {
    return this.request({
      path: '/analytics/usage',
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Batch operations
   */
  async batch(operations) {
    return this.request({
      path: '/api/v1/batch',
      method: 'POST',
      body: { operations }
    });
  }

  /**
   * Close SDK and cleanup resources
   */
  close() {
    // Clear rate limiters
    this.rateLimiters.clear();
    
    // Clear request queue
    this.requestQueue = [];
    
    // Remove event listeners
    this.removeAllListeners();
  }
}

/**
 * Base resource class
 */
class BaseResource {
  constructor(client) {
    this.client = client;
  }

  /**
   * Make request through client
   */
  request(options) {
    return this.client.request(options);
  }
}

/**
 * Products Resource
 */
class ProductsResource extends BaseResource {
  /**
   * List products with filtering and pagination
   */
  async list(options = {}) {
    const params = new URLSearchParams();
    
    if (options.limit) params.append('limit', options.limit);
    if (options.offset) params.append('offset', options.offset);
    if (options.category) params.append('category', options.category);
    if (options.status) params.append('status', options.status);
    if (options.search) params.append('search', options.search);
    if (options.sortBy) params.append('sort_by', options.sortBy);
    if (options.sortOrder) params.append('sort_order', options.sortOrder);

    const query = params.toString();
    const path = `/api/v1/products${query ? '?' + query : ''}`;

    return this.request({
      path,
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Get product by ID
   */
  async get(id, options = {}) {
    return this.request({
      path: `/api/v1/products/${id}`,
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Create new product
   */
  async create(data, options = {}) {
    return this.request({
      path: '/api/v1/products',
      method: 'POST',
      body: data,
      headers: options.headers
    });
  }

  /**
   * Update existing product
   */
  async update(id, data, options = {}) {
    return this.request({
      path: `/api/v1/products/${id}`,
      method: 'PUT',
      body: data,
      headers: options.headers
    });
  }

  /**
   * Delete product
   */
  async delete(id, options = {}) {
    return this.request({
      path: `/api/v1/products/${id}`,
      method: 'DELETE',
      headers: options.headers
    });
  }

  /**
   * Update product inventory
   */
  async updateInventory(id, inventoryData, options = {}) {
    return this.request({
      path: `/api/v1/products/${id}/inventory`,
      method: 'PATCH',
      body: inventoryData,
      headers: options.headers
    });
  }

  /**
   * Bulk operations
   */
  async bulkUpdate(updates, options = {}) {
    return this.request({
      path: '/api/v1/products/bulk',
      method: 'POST',
      body: { updates },
      headers: options.headers
    });
  }
}

/**
 * Inventory Resource
 */
class InventoryResource extends BaseResource {
  /**
   * Get inventory data
   */
  async list(options = {}) {
    const params = new URLSearchParams();
    
    if (options.location) params.append('location', options.location);
    if (options.productId) params.append('product_id', options.productId);
    if (options.lowStock) params.append('low_stock', options.lowStock);

    const query = params.toString();
    const path = `/api/v1/inventory${query ? '?' + query : ''}`;

    return this.request({
      path,
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Update inventory levels
   */
  async update(data, options = {}) {
    return this.request({
      path: '/api/v1/inventory',
      method: 'POST',
      body: data,
      headers: options.headers
    });
  }

  /**
   * Adjust inventory
   */
  async adjust(productId, adjustment, options = {}) {
    return this.request({
      path: `/api/v1/inventory/${productId}/adjust`,
      method: 'POST',
      body: adjustment,
      headers: options.headers
    });
  }

  /**
   * Get low stock alerts
   */
  async getLowStock(options = {}) {
    return this.request({
      path: '/api/v1/inventory/low-stock',
      method: 'GET',
      headers: options.headers
    });
  }
}

/**
 * Orders Resource
 */
class OrdersResource extends BaseResource {
  /**
   * List orders
   */
  async list(options = {}) {
    const params = new URLSearchParams();
    
    if (options.status) params.append('status', options.status);
    if (options.customerId) params.append('customer_id', options.customerId);
    if (options.dateFrom) params.append('date_from', options.dateFrom);
    if (options.dateTo) params.append('date_to', options.dateTo);

    const query = params.toString();
    const path = `/api/v1/orders${query ? '?' + query : ''}`;

    return this.request({
      path,
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Get order by ID
   */
  async get(id, options = {}) {
    return this.request({
      path: `/api/v1/orders/${id}`,
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Create new order
   */
  async create(data, options = {}) {
    return this.request({
      path: '/api/v1/orders',
      method: 'POST',
      body: data,
      headers: options.headers
    });
  }

  /**
   * Update order
   */
  async update(id, data, options = {}) {
    return this.request({
      path: `/api/v1/orders/${id}`,
      method: 'PUT',
      body: data,
      headers: options.headers
    });
  }

  /**
   * Cancel order
   */
  async cancel(id, reason, options = {}) {
    return this.request({
      path: `/api/v1/orders/${id}/cancel`,
      method: 'POST',
      body: { reason },
      headers: options.headers
    });
  }
}

/**
 * Categories Resource
 */
class CategoriesResource extends BaseResource {
  /**
   * List categories
   */
  async list(options = {}) {
    const params = new URLSearchParams();
    
    if (options.parentId) params.append('parent_id', options.parentId);
    if (options.includeChildren) params.append('include_children', options.includeChildren);

    const query = params.toString();
    const path = `/api/v1/categories${query ? '?' + query : ''}`;

    return this.request({
      path,
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Create category
   */
  async create(data, options = {}) {
    return this.request({
      path: '/api/v1/categories',
      method: 'POST',
      body: data,
      headers: options.headers
    });
  }

  /**
   * Update category
   */
  async update(id, data, options = {}) {
    return this.request({
      path: `/api/v1/categories/${id}`,
      method: 'PUT',
      body: data,
      headers: options.headers
    });
  }
}

/**
 * Suppliers Resource
 */
class SuppliersResource extends BaseResource {
  /**
   * List suppliers
   */
  async list(options = {}) {
    const params = new URLSearchParams();
    
    if (options.status) params.append('status', options.status);
    if (options.search) params.append('search', options.search);

    const query = params.toString();
    const path = `/api/v1/suppliers${query ? '?' + query : ''}`;

    return this.request({
      path,
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Create supplier
   */
  async create(data, options = {}) {
    return this.request({
      path: '/api/v1/suppliers',
      method: 'POST',
      body: data,
      headers: options.headers
    });
  }
}

/**
 * Analytics Resource
 */
class AnalyticsResource extends BaseResource {
  /**
   * Get analytics data
   */
  async get(options = {}) {
    const params = new URLSearchParams();
    
    if (options.timeRange) params.append('range', options.timeRange);
    if (options.metrics) params.append('metrics', options.metrics);

    const query = params.toString();
    const path = `/api/v1/analytics${query ? '?' + query : ''}`;

    return this.request({
      path,
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Get dashboard data
   */
  async dashboard(options = {}) {
    return this.request({
      path: '/analytics/dashboard',
      method: 'GET',
      headers: options.headers
    });
  }
}

/**
 * Users Resource
 */
class UsersResource extends BaseResource {
  /**
   * List users
   */
  async list(options = {}) {
    const params = new URLSearchParams();
    
    if (options.role) params.append('role', options.role);
    if (options.status) params.append('status', options.status);

    const query = params.toString();
    const path = `/api/v1/users${query ? '?' + query : ''}`;

    return this.request({
      path,
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Create user
   */
  async create(data, options = {}) {
    return this.request({
      path: '/api/v1/users',
      method: 'POST',
      body: data,
      headers: options.headers
    });
  }
}

/**
 * Webhooks Resource
 */
class WebhooksResource extends BaseResource {
  /**
   * Create webhook subscription
   */
  async create(data, options = {}) {
    return this.request({
      path: '/webhooks/subscriptions',
      method: 'POST',
      body: data,
      headers: options.headers
    });
  }

  /**
   * List webhook subscriptions
   */
  async list(options = {}) {
    return this.request({
      path: '/webhooks/subscriptions',
      method: 'GET',
      headers: options.headers
    });
  }

  /**
   * Test webhook
   */
  async test(id, options = {}) {
    return this.request({
      path: `/webhooks/subscriptions/${id}/test`,
      method: 'POST',
      body: options.testData || {},
      headers: options.headers
    });
  }
}

// Export for different module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ValveInventory;
} else if (typeof define === 'function' && define.amd) {
  define([], function() {
    return ValveInventory;
  });
} else {
  global.ValveInventory = ValveInventory;
}