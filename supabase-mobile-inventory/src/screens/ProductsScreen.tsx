import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import { useProducts } from '../hooks/useData';
import { Button, Input, Card, Header, RefreshableList } from '../components/UI';
import { Product } from '../types/supabase';

interface ProductsScreenProps {
  onNavigate: (screen: string, params?: any) => void;
}

export function ProductsScreen({ onNavigate }: ProductsScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  // Estados para el formulario
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    description: '',
    unit_price: '0',
    stock_current: '0',
    stock_minimum: '0',
    stock_maximum: '0',
    unit_measure: 'unidad',
  });

  const {
    products,
    loading,
    error,
    refresh,
    search,
    createProduct,
    updateProduct,
    deleteProduct,
    getProduct,
  } = useProducts({
    search: searchQuery,
    realtime: true,
  });

  // Limpiar formulario
  const clearForm = useCallback(() => {
    setFormData({
      name: '',
      sku: '',
      description: '',
      unit_price: '0',
      stock_current: '0',
      stock_minimum: '0',
      stock_maximum: '0',
      unit_measure: 'unidad',
    });
    setEditingProduct(null);
  }, []);

  // Manejar búsqueda
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      search(query);
    } else {
      refresh();
    }
  }, [search, refresh]);

  // Manejar creación/edición
  const handleSaveProduct = async () => {
    try {
      // Validaciones
      if (!formData.name.trim()) {
        Alert.alert('Error', 'El nombre es requerido');
        return;
      }
      if (!formData.sku.trim()) {
        Alert.alert('Error', 'El SKU es requerido');
        return;
      }

      const productData = {
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        description: formData.description.trim() || null,
        unit_price: parseFloat(formData.unit_price) || 0,
        stock_current: parseInt(formData.stock_current) || 0,
        stock_minimum: parseInt(formData.stock_minimum) || 0,
        stock_maximum: parseInt(formData.stock_maximum) || 0,
        unit_measure: formData.unit_measure,
        is_active: true,
        created_by: 'mobile-user', // En producción obtener del contexto
      };

      if (editingProduct) {
        await updateProduct(editingProduct.id, productData);
        Alert.alert('Éxito', 'Producto actualizado correctamente');
      } else {
        await createProduct(productData);
        Alert.alert('Éxito', 'Producto creado correctamente');
      }

      setShowAddModal(false);
      clearForm();
      refresh();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Error al guardar el producto');
    }
  };

  // Manejar edición
  const handleEditProduct = async (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      description: product.description || '',
      unit_price: product.unit_price.toString(),
      stock_current: product.stock_current.toString(),
      stock_minimum: product.stock_minimum.toString(),
      stock_maximum: product.stock_maximum.toString(),
      unit_measure: product.unit_measure,
    });
    setShowAddModal(true);
  };

  // Manejar eliminación
  const handleDeleteProduct = (product: Product) => {
    Alert.alert(
      'Eliminar Producto',
      `¿Estás seguro de que quieres eliminar "${product.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteProduct(product.id);
              Alert.alert('Éxito', 'Producto eliminado correctamente');
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Error al eliminar el producto');
            }
          },
        },
      ]
    );
  };

  // Renderizar producto
  const renderProduct = ({ item: product }: { item: Product }) => {
    const isLowStock = product.stock_current <= product.stock_minimum;

    return (
      <Card style={styles.productCard}>
        <View style={styles.productHeader}>
          <View style={styles.productInfo}>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.productSku}>SKU: {product.sku}</Text>
            {product.description && (
              <Text style={styles.productDescription} numberOfLines={2}>
                {product.description}
              </Text>
            )}
          </View>
          
          <View style={styles.productActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleEditProduct(product)}
            >
              <Text style={styles.editIcon}>✏️</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.deleteButton]}
              onPress={() => handleDeleteProduct(product)}
            >
              <Text style={styles.deleteIcon}>🗑️</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.productDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Precio:</Text>
            <Text style={styles.detailValue}>
              ${product.unit_price.toFixed(2)}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Stock actual:</Text>
            <Text style={[
              styles.detailValue,
              isLowStock && styles.lowStockText
            ]}>
              {product.stock_current} {product.unit_measure}
              {isLowStock && ' ⚠️'}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Stock mínimo:</Text>
            <Text style={styles.detailValue}>
              {product.stock_minimum} {product.unit_measure}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Estado:</Text>
            <Text style={[
              styles.detailValue,
              { color: product.is_active ? '#34C759' : '#FF3B30' }
            ]}>
              {product.is_active ? 'Activo' : 'Inactivo'}
            </Text>
          </View>
        </View>

        <View style={styles.productFooter}>
          <TouchableOpacity
            style={styles.footerButton}
            onPress={() => onNavigate('ProductDetail', { productId: product.id })}
          >
            <Text style={styles.footerButtonText}>Ver Detalles</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.footerButton}
            onPress={() => onNavigate('StockUpdate', { productId: product.id })}
          >
            <Text style={styles.footerButtonText}>Actualizar Stock</Text>
          </TouchableOpacity>
        </View>
      </Card>
    );
  };

  // Renderizar modal de formulario
  const renderFormModal = () => (
    <Modal
      visible={showAddModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <Header
          title={editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
          subtitle=""
          leftComponent={
            <TouchableOpacity onPress={() => {
              setShowAddModal(false);
              clearForm();
            }}>
              <Text style={styles.headerIcon}>✕</Text>
            </TouchableOpacity>
          }
          rightComponent={
            <TouchableOpacity onPress={handleSaveProduct}>
              <Text style={styles.headerIcon}>✓</Text>
            </TouchableOpacity>
          }
        />

        <View style={styles.formContainer}>
          <ScrollView style={styles.formScroll}>
            <Input
              label="Nombre *"
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              placeholder="Nombre del producto"
            />

            <Input
              label="SKU *"
              value={formData.sku}
              onChangeText={(text) => setFormData({ ...formData, sku: text })}
              placeholder="Código SKU"
            />

            <Input
              label="Descripción"
              value={formData.description}
              onChangeText={(text) => setFormData({ ...formData, description: text })}
              placeholder="Descripción del producto"
              multiline
              numberOfLines={3}
            />

            <Input
              label="Precio unitario"
              value={formData.unit_price}
              onChangeText={(text) => setFormData({ ...formData, unit_price: text })}
              placeholder="0.00"
              keyboardType="numeric"
            />

            <Input
              label="Stock actual"
              value={formData.stock_current}
              onChangeText={(text) => setFormData({ ...formData, stock_current: text })}
              placeholder="0"
              keyboardType="numeric"
            />

            <Input
              label="Stock mínimo"
              value={formData.stock_minimum}
              onChangeText={(text) => setFormData({ ...formData, stock_minimum: text })}
              placeholder="0"
              keyboardType="numeric"
            />

            <Input
              label="Stock máximo"
              value={formData.stock_maximum}
              onChangeText={(text) => setFormData({ ...formData, stock_maximum: text })}
              placeholder="0"
              keyboardType="numeric"
            />

            <Input
              label="Unidad de medida"
              value={formData.unit_measure}
              onChangeText={(text) => setFormData({ ...formData, unit_measure: text })}
              placeholder="unidad, kg, litro, etc."
            />

            <Button
              title={editingProduct ? 'Actualizar Producto' : 'Crear Producto'}
              onPress={handleSaveProduct}
              style={styles.saveButton}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <Header
        title="Productos"
        subtitle={`${products.length} productos`}
        leftComponent={
          <TouchableOpacity onPress={() => onNavigate('Dashboard')}>
            <Text style={styles.headerIcon}>←</Text>
          </TouchableOpacity>
        }
        rightComponent={
          <TouchableOpacity onPress={() => setShowAddModal(true)}>
            <Text style={styles.headerIcon}>＋</Text>
          </TouchableOpacity>
        }
      />

      {/* Barra de búsqueda */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar productos..."
          value={searchQuery}
          onChangeText={handleSearch}
          returnKeyType="search"
        />
        {searchQuery ? (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={() => handleSearch('')}
          >
            <Text style={styles.clearIcon}>✕</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.searchIcon}>🔍</Text>
        )}
      </View>

      {/* Lista de productos */}
      <RefreshableList
        data={products}
        renderItem={renderProduct}
        keyExtractor={(item) => item.id}
        onRefresh={refresh}
        refreshing={loading}
        emptyMessage="No se encontraron productos"
        style={styles.listContainer}
      />

      {/* Modal de formulario */}
      {renderFormModal()}

      {/* Error state */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error: {error}</Text>
          <Button
            title="Reintentar"
            onPress={refresh}
            variant="outline"
            size="small"
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  headerIcon: {
    fontSize: 24,
    color: '#FFFFFF',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D1D6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#F2F2F7',
  },
  searchIcon: {
    fontSize: 18,
    marginLeft: -35,
    marginRight: 10,
  },
  clearButton: {
    marginLeft: -35,
    marginRight: 10,
    padding: 5,
  },
  clearIcon: {
    fontSize: 16,
    color: '#8E8E93',
  },
  listContainer: {
    flex: 1,
    padding: 16,
  },
  productCard: {
    marginBottom: 12,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 4,
  },
  productSku: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 4,
  },
  productDescription: {
    fontSize: 14,
    color: '#8E8E93',
    fontStyle: 'italic',
  },
  productActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    backgroundColor: '#F2F2F7',
    borderRadius: 6,
  },
  deleteButton: {
    backgroundColor: '#FFE5E5',
  },
  editIcon: {
    fontSize: 16,
  },
  deleteIcon: {
    fontSize: 16,
  },
  productDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  detailLabel: {
    fontSize: 14,
    color: '#8E8E93',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000000',
  },
  lowStockText: {
    color: '#FF3B30',
  },
  productFooter: {
    flexDirection: 'row',
    gap: 8,
  },
  footerButton: {
    flex: 1,
    paddingVertical: 8,
    backgroundColor: '#007AFF',
    borderRadius: 6,
    alignItems: 'center',
  },
  footerButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  formContainer: {
    flex: 1,
    padding: 16,
  },
  formScroll: {
    flex: 1,
  },
  saveButton: {
    marginTop: 20,
    marginBottom: 40,
  },
  // Error styles
  errorContainer: {
    padding: 16,
    backgroundColor: '#FFE5E5',
    margin: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
    marginBottom: 8,
    textAlign: 'center',
  },
});

export default ProductsScreen;