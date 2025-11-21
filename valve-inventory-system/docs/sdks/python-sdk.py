"""
Valve Inventory API SDK for Python
@version 1.8.3
@author Valve Inventory Team
@description Complete SDK for interacting with Valve Inventory API
"""

import json
import time
import logging
from typing import Dict, List, Optional, Any, Union
from urllib.parse import urljoin, urlparse
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
import gzip
from io import BytesIO


class ValveInventoryError(Exception):
    """Base exception for Valve Inventory SDK"""
    pass


class RateLimitError(ValveInventoryError):
    """Raised when rate limit is exceeded"""
    pass


class AuthenticationError(ValveInventoryError):
    """Raised when authentication fails"""
    pass


class APIError(ValveInventoryError):
    """Base API error with status code and details"""
    
    def __init__(self, message: str, status_code: int = None, details: Dict = None):
        super().__init__(message)
        self.status_code = status_code
        self.details = details or {}


class ValveInventory:
    """
    Main Valve Inventory SDK client
    
    Example:
        client = ValveInventory(api_key='your_api_key')
        products = client.products.list()
    """
    
    def __init__(self, api_key: str = None, base_url: str = None, **kwargs):
        """
        Initialize the Valve Inventory client
        
        Args:
            api_key: API key for authentication
            base_url: Base URL for API requests
            timeout: Request timeout in seconds
            retry_attempts: Number of retry attempts
            retry_delay: Delay between retries in seconds
            enable_logging: Enable request logging
            compression: Enable response compression
        """
        
        self.config = {
            'api_key': api_key or kwargs.get('api_key') or self._get_env_var('VALVE_API_KEY'),
            'base_url': base_url or kwargs.get('base_url') or 'https://api.valve-inventory.com',
            'timeout': kwargs.get('timeout', 30),
            'retry_attempts': kwargs.get('retry_attempts', 3),
            'retry_delay': kwargs.get('retry_delay', 1.0),
            'enable_logging': kwargs.get('enable_logging', False),
            'compression': kwargs.get('compression', True)
        }
        
        if not self.config['api_key']:
            raise ValueError('API key is required. Set api_key parameter or VALVE_API_KEY environment variable.')
        
        # Setup session with retry strategy
        self.session = requests.Session()
        retry_strategy = Retry(
            total=self.config['retry_attempts'],
            backoff_factor=self.config['retry_delay'],
            status_forcelist=[429, 500, 502, 503, 504],
        )
        adapter = HTTPAdapter(max_retries=retry_strategy)
        self.session.mount("http://", adapter)
        self.session.mount("https://", adapter)
        
        # Setup headers
        self.session.headers.update({
            'Authorization': f'Bearer {self.config["api_key"]}',
            'Accept': 'application/json',
            'User-Agent': 'ValveInventory-Python-SDK/1.8.3',
            'Content-Type': 'application/json'
        })
        
        if self.config['compression']:
            self.session.headers.update({
                'Accept-Encoding': 'gzip, deflate'
            })
        
        # Setup logging
        self._setup_logging()
        
        # Initialize resources
        self._initialize_resources()
    
    def _get_env_var(self, name: str) -> Optional[str]:
        """Get environment variable"""
        import os
        return os.environ.get(name)
    
    def _setup_logging(self):
        """Setup logging configuration"""
        if self.config['enable_logging']:
            logging.basicConfig(level=logging.INFO)
            self.logger = logging.getLogger(__name__)
        else:
            self.logger = logging.getLogger(__name__)
            self.logger.addHandler(logging.NullHandler())
    
    def _initialize_resources(self):
        """Initialize API resource classes"""
        self.products = ProductsResource(self)
        self.inventory = InventoryResource(self)
        self.orders = OrdersResource(self)
        self.categories = CategoriesResource(self)
        self.suppliers = SuppliersResource(self)
        self.analytics = AnalyticsResource(self)
        self.users = UsersResource(self)
        self.webhooks = WebhooksResource(self)
    
    def request(self, method: str, path: str, **kwargs) -> Dict[str, Any]:
        """
        Make authenticated API request
        
        Args:
            method: HTTP method
            path: API endpoint path
            **kwargs: Additional request parameters
            
        Returns:
            API response data
            
        Raises:
            APIError: For API errors
            RateLimitError: For rate limit errors
            AuthenticationError: For auth errors
        """
        
        url = urljoin(self.config['base_url'], path)
        request_kwargs = {
            'method': method,
            'url': url,
            'timeout': self.config['timeout'],
            **kwargs
        }
        
        if 'data' in kwargs:
            request_kwargs['json'] = kwargs['data']
        
        try:
            response = self.session.request(**request_kwargs)
            
            # Handle rate limiting
            if response.status_code == 429:
                retry_after = int(response.headers.get('Retry-After', 60))
                raise RateLimitError(
                    f"Rate limit exceeded. Retry after {retry_after} seconds",
                    retry_after=retry_after
                )
            
            # Parse response
            data = self._parse_response(response)
            
            # Log request if enabled
            if self.config['enable_logging']:
                self.logger.info(f"{method} {path} - {response.status_code}")
            
            return data
            
        except requests.RequestException as e:
            self.logger.error(f"Request failed: {str(e)}")
            raise APIError(f"Request failed: {str(e)}") from e
    
    def _parse_response(self, response: requests.Response) -> Dict[str, Any]:
        """Parse HTTP response"""
        try:
            # Handle compressed responses
            if response.headers.get('content-encoding') == 'gzip':
                compressed_data = response.content
                decompressed_data = gzip.decompress(compressed_data)
                data = json.loads(decompressed_data.decode('utf-8'))
            else:
                data = response.json()
            
            # Add metadata
            data['_meta'] = {
                'status_code': response.status_code,
                'headers': dict(response.headers),
                'timestamp': response.headers.get('date', time.strftime('%Y-%m-%d %H:%M:%S'))
            }
            
            return data
            
        except (json.JSONDecodeError, UnicodeDecodeError) as e:
            raise APIError(f"Failed to parse response: {str(e)}") from e
    
    def health_check(self) -> Dict[str, Any]:
        """Perform health check"""
        return self.request('GET', '/health')
    
    def get_usage(self, **options) -> Dict[str, Any]:
        """Get API usage statistics"""
        return self.request('GET', '/analytics/usage', params=options)
    
    def batch(self, operations: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Execute batch operations"""
        return self.request('POST', '/api/v1/batch', data={'operations': operations})
    
    def close(self):
        """Close session and cleanup resources"""
        self.session.close()
    
    def __enter__(self):
        """Context manager entry"""
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit"""
        self.close()


class BaseResource:
    """Base resource class"""
    
    def __init__(self, client: ValveInventory):
        self.client = client
    
    def request(self, method: str, path: str, **kwargs):
        """Make request through client"""
        return self.client.request(method, path, **kwargs)


class ProductsResource(BaseResource):
    """Products API resource"""
    
    def list(self, **options) -> Dict[str, Any]:
        """List products with filtering and pagination"""
        return self.request('GET', '/api/v1/products', params=options)
    
    def get(self, product_id: str, **options) -> Dict[str, Any]:
        """Get product by ID"""
        return self.request('GET', f'/api/v1/products/{product_id}', params=options)
    
    def create(self, data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Create new product"""
        return self.request('POST', '/api/v1/products', data=data, params=options)
    
    def update(self, product_id: str, data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Update existing product"""
        return self.request('PUT', f'/api/v1/products/{product_id}', data=data, params=options)
    
    def delete(self, product_id: str, **options) -> Dict[str, Any]:
        """Delete product"""
        return self.request('DELETE', f'/api/v1/products/{product_id}', params=options)
    
    def update_inventory(self, product_id: str, inventory_data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Update product inventory"""
        return self.request('PATCH', f'/api/v1/products/{product_id}/inventory', data=inventory_data, params=options)
    
    def bulk_update(self, updates: List[Dict[str, Any]], **options) -> Dict[str, Any]:
        """Bulk update products"""
        return self.request('POST', '/api/v1/products/bulk', data={'updates': updates}, params=options)


class InventoryResource(BaseResource):
    """Inventory API resource"""
    
    def list(self, **options) -> Dict[str, Any]:
        """Get inventory data"""
        return self.request('GET', '/api/v1/inventory', params=options)
    
    def update(self, data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Update inventory levels"""
        return self.request('POST', '/api/v1/inventory', data=data, params=options)
    
    def adjust(self, product_id: str, adjustment: Dict[str, Any], **options) -> Dict[str, Any]:
        """Adjust inventory"""
        return self.request('POST', f'/api/v1/inventory/{product_id}/adjust', data=adjustment, params=options)
    
    def get_low_stock(self, **options) -> Dict[str, Any]:
        """Get low stock alerts"""
        return self.request('GET', '/api/v1/inventory/low-stock', params=options)


class OrdersResource(BaseResource):
    """Orders API resource"""
    
    def list(self, **options) -> Dict[str, Any]:
        """List orders"""
        return self.request('GET', '/api/v1/orders', params=options)
    
    def get(self, order_id: str, **options) -> Dict[str, Any]:
        """Get order by ID"""
        return self.request('GET', f'/api/v1/orders/{order_id}', params=options)
    
    def create(self, data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Create new order"""
        return self.request('POST', '/api/v1/orders', data=data, params=options)
    
    def update(self, order_id: str, data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Update order"""
        return self.request('PUT', f'/api/v1/orders/{order_id}', data=data, params=options)
    
    def cancel(self, order_id: str, reason: str, **options) -> Dict[str, Any]:
        """Cancel order"""
        return self.request('POST', f'/api/v1/orders/{order_id}/cancel', data={'reason': reason}, params=options)


class CategoriesResource(BaseResource):
    """Categories API resource"""
    
    def list(self, **options) -> Dict[str, Any]:
        """List categories"""
        return self.request('GET', '/api/v1/categories', params=options)
    
    def create(self, data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Create category"""
        return self.request('POST', '/api/v1/categories', data=data, params=options)
    
    def update(self, category_id: str, data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Update category"""
        return self.request('PUT', f'/api/v1/categories/{category_id}', data=data, params=options)


class SuppliersResource(BaseResource):
    """Suppliers API resource"""
    
    def list(self, **options) -> Dict[str, Any]:
        """List suppliers"""
        return self.request('GET', '/api/v1/suppliers', params=options)
    
    def create(self, data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Create supplier"""
        return self.request('POST', '/api/v1/suppliers', data=data, params=options)


class AnalyticsResource(BaseResource):
    """Analytics API resource"""
    
    def get(self, **options) -> Dict[str, Any]:
        """Get analytics data"""
        return self.request('GET', '/api/v1/analytics', params=options)
    
    def dashboard(self, **options) -> Dict[str, Any]:
        """Get dashboard data"""
        return self.request('GET', '/analytics/dashboard', params=options)


class UsersResource(BaseResource):
    """Users API resource"""
    
    def list(self, **options) -> Dict[str, Any]:
        """List users"""
        return self.request('GET', '/api/v1/users', params=options)
    
    def create(self, data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Create user"""
        return self.request('POST', '/api/v1/users', data=data, params=options)


class WebhooksResource(BaseResource):
    """Webhooks API resource"""
    
    def create(self, data: Dict[str, Any], **options) -> Dict[str, Any]:
        """Create webhook subscription"""
        return self.request('POST', '/webhooks/subscriptions', data=data, params=options)
    
    def list(self, **options) -> Dict[str, Any]:
        """List webhook subscriptions"""
        return self.request('GET', '/webhooks/subscriptions', params=options)
    
    def test(self, webhook_id: str, test_data: Dict[str, Any] = None, **options) -> Dict[str, Any]:
        """Test webhook"""
        return self.request('POST', f'/webhooks/subscriptions/{webhook_id}/test', data=test_data or {}, params=options)


# Convenience function for quick initialization
def create_client(api_key: str = None, **kwargs) -> ValveInventory:
    """Create and return a ValveInventory client instance"""
    return ValveInventory(api_key=api_key, **kwargs)


# Export main classes and functions
__all__ = [
    'ValveInventory',
    'ValveInventoryError',
    'RateLimitError',
    'AuthenticationError',
    'APIError',
    'ProductsResource',
    'InventoryResource',
    'OrdersResource',
    'CategoriesResource',
    'SuppliersResource',
    'AnalyticsResource',
    'UsersResource',
    'WebhooksResource',
    'create_client'
]