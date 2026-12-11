import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import rawColors from '@/constants/colors';
import { useAuth } from '@/src/presentation/context/AuthContext';
import { useProducts } from '@/src/presentation/context/ProductContext';
import { ApiPredictionService } from '@/src/services/prediction/predictionService';

const predictionService = new ApiPredictionService();
const heroIconSource = require('../assets/images/Cajas.png');

export default function PredictionsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuth();
  const { products, loading: productsLoading } = useProducts();

  // Estados de carga y UI
  const [initialLoading, setInitialLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [predictionData, setPredictionData] = useState<any>(null);
  const [loadingPrediction, setLoadingPrediction] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Mapa para guardar las predicciones de la lista de urgentes: { [productId]: demanda_predicha }
  const [urgentPredictions, setUrgentPredictions] = useState<Record<string, number>>({});
  const [loadingUrgentMap, setLoadingUrgentMap] = useState<Record<string, boolean>>({});

  // Detectar productos con stock crítico o bajo
  const urgentProducts = products.filter((p: any) => {
    const stock = p.stock ?? 0;
    const minStock = p.stock_minimo ?? p.punto_reorden ?? 5;
    return stock <= minStock;
  });

  // Precargar las predicciones para mostrar en cada elemento de la lista al entrar
  useEffect(() => {
    if (!productsLoading && products.length > 0) {
      if (session?.storeId) {
        urgentProducts.forEach((p: any) => {
          fetchUrgentPrediction(p.id, session.storeId as string);
        });
      }
      setInitialLoading(false);
    } else if (!productsLoading && products.length === 0) {
      setInitialLoading(false);
    }
  }, [productsLoading, products]);

  const fetchUrgentPrediction = async (productId: string, storeId: string) => {
    setLoadingUrgentMap(prev => ({ ...prev, [productId]: true }));
    try {
      const result = await predictionService.predictDemand({
        productId,
        storeId,
      });
      const resAny = result as any;
      const demanda = resAny?.demanda_predicha ?? resAny?.predictedQuantity ?? resAny?.predicted_quantity ?? 0;
      setUrgentPredictions(prev => ({ ...prev, [productId]: demanda }));
    } catch (e) {
      // Ignorar error silencioso en items individuales
    } finally {
      setLoadingUrgentMap(prev => ({ ...prev, [productId]: false }));
    }
  };

  const handlePredict = async (product: any) => {
    if (!session?.storeId) {
      setErrorMessage('No se encontró una tienda asociada.');
      return;
    }

    setSelectedProduct(product);
    setLoadingPrediction(true);
    setPredictionData(null);
    setErrorMessage(null);

    try {
      const result = await predictionService.predictDemand({
        productId: product.id,
        storeId: session.storeId as string,
      });
      setPredictionData(result);
    } catch (error: any) {
      setErrorMessage(error.message || 'Error al conectar con la IA de predicción.');
    } finally {
      setLoadingPrediction(false);
    }
  };

  // Filtrar productos según la búsqueda del tendero
  const filteredProducts = products.filter((p: any) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (initialLoading || productsLoading) {
    return (
      <LinearGradient
        colors={rawColors.brand.gradient}
        locations={rawColors.brand.gradientLocations}
        style={styles.loadingContainer}
      >
        <View style={styles.loadingCard}>
          <Image source={heroIconSource} style={styles.loadingLogo} />
          <ActivityIndicator size="large" color="#1F5C8C" style={{ marginVertical: 12 }} />
          <Text style={styles.loadingTitle}>Gwen IA Analizando</Text>
          <Text style={styles.loadingSubtitle}>Calculando reabastecimiento inmediato...</Text>
        </View>
      </LinearGradient>
    );
  }

  // Extraer valores si se selecciona un producto específico en el buscador
  const resSelectedAny = predictionData as any;
  const demandaCalculada = resSelectedAny?.demanda_predicha ?? resSelectedAny?.predictedQuantity ?? resSelectedAny?.predicted_quantity ?? 0;
  const mensajeCalculado = resSelectedAny?.mensaje ?? resSelectedAny?.message ?? `Se proyecta una demanda de ${demandaCalculada} unidades para los próximos 7 días.`;

  return (
    <LinearGradient
      colors={rawColors.brand.gradient}
      locations={rawColors.brand.gradientLocations}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.root}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Encabezado */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <Feather name="arrow-left" size={22} color="#FFFFFF" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>Inteligencia Artificial</Text>
            <Text style={styles.title}>Sugerencias de Pedido</Text>
            <Text style={styles.storeName}>{session?.storeName ?? 'Tu tienda'}</Text>
          </View>
        </View>

        {/* Sección 1: Alertas Urgentes (Diseño Intuitivo y Directo para Tenderos) */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>🚨 Urgente: Lo que debes pedir</Text>
            <Text style={styles.badgeCount}>{urgentProducts.length} productos</Text>
          </View>
          <Text style={styles.sectionSubtitle}>
            Productos con stock bajo. Estos son los que necesitas encargar ya para no perder ventas.
          </Text>

          {urgentProducts.length === 0 ? (
            <View style={styles.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Feather name="check-circle" size={20} color="#10B981" />
                <Text style={styles.cardTextBold}>¡Excelente! No hay productos con stock crítico en este momento.</Text>
              </View>
            </View>
          ) : (
            urgentProducts.map((product: any) => {
              const isSelected = selectedProduct?.id === product.id;
              const predDemanda = urgentPredictions[product.id];
              const isLoadingItem = loadingUrgentMap[product.id];

              return (
                <Pressable
                  key={product.id}
                  onPress={() => handlePredict(product)}
                  style={[styles.urgentCard, isSelected && styles.urgentRowSelected]}
                >
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={styles.productNameLarge}>{product.name}</Text>
                    <View style={styles.badgeInfoRow}>
                      <Text style={styles.stockText}>Stock actual: {product.stock ?? 0}</Text>
                    </View>
                  </View>

                  {/* Número grande y llamativo de lo que debe encargar */}
                  <View style={styles.orderPill}>
                    <Text style={styles.orderPillLabel}>DEBES ENCARGAR</Text>
                    <Text style={styles.orderPillValue}>
                      {isLoadingItem ? '...' : (predDemanda !== undefined ? `${predDemanda} unds` : '...')}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>

        {/* Sección 2: Detalle al seleccionar un producto (buscador o lista) */}
        {selectedProduct && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultTag}>📊 Detalle del Producto</Text>
                <Text style={styles.resultHeaderTitle}>{selectedProduct.name}</Text>
              </View>
              <Pressable onPress={() => setSelectedProduct(null)} style={styles.closeDetailBtn}>
                <Feather name="x" size={16} color="#475569" />
              </Pressable>
            </View>

            {loadingPrediction ? (
              <View style={styles.loaderContainer}>
                <ActivityIndicator size="small" color="#1F5C8C" />
                <Text style={styles.loaderText}>Calculando...</Text>
              </View>
            ) : errorMessage ? (
              <Text style={styles.errorText}>{errorMessage}</Text>
            ) : predictionData ? (
              <View style={styles.resultContent}>
                <View style={styles.metricBoxHighlight}>
                  <Text style={styles.metricLabelHighlight}>Cantidad sugerida a encargar</Text>
                  <Text style={styles.metricValueHighlight}>{demandaCalculada} unidades</Text>
                </View>

                <View style={styles.suggestionBox}>
                  <Feather name="shopping-cart" size={16} color="#1F5C8C" />
                  <Text style={styles.suggestionText}>
                    {mensajeCalculado}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        )}

        {/* Sección 3: Buscador de Todos los Productos */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>🔍 Consultar otro producto</Text>
          
          <View style={styles.searchBox}>
            <Feather name="search" size={18} color="#5B7184" />
            <TextInput
              style={styles.searchInput}
              placeholder="Escribe el nombre del producto..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Feather name="x-circle" size={16} color="#5B7184" />
              </Pressable>
            )}
          </View>

          {filteredProducts.map((product: any) => {
            const isSelected = selectedProduct?.id === product.id;
            return (
              <Pressable
                key={product.id}
                onPress={() => handlePredict(product)}
                style={[styles.productRow, isSelected && styles.productRowSelected]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.productName}>{product.name}</Text>
                  <Text style={styles.productCategory}>Stock actual: {product.stock ?? 0} unds</Text>
                </View>
                <View style={styles.actionButtonBadge}>
                  <Text style={styles.actionButtonText}>Ver</Text>
                  <Feather name="chevron-right" size={14} color="#1F5C8C" />
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 20 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingCard: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 32, alignItems: 'center', width: '100%', maxWidth: 320, gap: 10 },
  loadingLogo: { width: 56, height: 56, resizeMode: 'contain' },
  loadingTitle: { fontSize: 20, fontWeight: '700', color: '#16283D', marginTop: 8 },
  loadingSubtitle: { fontSize: 13, color: '#5B7184', textAlign: 'center', lineHeight: 18 },
  
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.1, color: 'rgba(255,255,255,0.82)' },
  title: { fontSize: 24, fontWeight: '700', color: '#FFFFFF', marginTop: 2 },
  storeName: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.82)', marginTop: 2 },

  sectionContainer: { gap: 10 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  sectionSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.8)', lineHeight: 16 },
  badgeCount: { backgroundColor: '#C94C4C', color: '#FFFFFF', fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },

  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16 },
  cardTextBold: { fontSize: 13, fontWeight: '700', color: '#16283D', flex: 1 },

  // Tarjetas urgentes rediseñadas para tenderos
  urgentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#F6E05E',
    gap: 12,
  },
  urgentRowSelected: { borderColor: '#1F5C8C', backgroundColor: '#F4F8FB' },
  productNameLarge: { fontSize: 16, fontWeight: '800', color: '#16283D' },
  badgeInfoRow: { flexDirection: 'row', alignItems: 'center' },
  stockText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  
  orderPill: {
    backgroundColor: '#EAF2F8',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1F5C8C',
  },
  orderPillLabel: { fontSize: 9, fontWeight: '800', color: '#1F5C8C', textTransform: 'uppercase' },
  orderPillValue: { fontSize: 15, fontWeight: '900', color: '#16283D', marginTop: 2 },

  resultCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, gap: 12, borderWidth: 2, borderColor: '#1F5C8C' },
  resultHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  resultTag: { fontSize: 11, fontWeight: '700', color: '#1F5C8C', textTransform: 'uppercase' },
  resultHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#16283D', marginTop: 2 },
  closeDetailBtn: { padding: 4, backgroundColor: '#F1F5F9', borderRadius: 8 },

  loaderContainer: { padding: 15, alignItems: 'center', gap: 6 },
  loaderText: { fontSize: 12, color: '#5B7184' },
  errorText: { color: '#C94C4C', fontWeight: '600', fontSize: 13 },
  resultContent: { gap: 10 },

  metricBoxHighlight: { backgroundColor: '#EAF2F8', padding: 14, borderRadius: 12, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#1F5C8C' },
  metricLabelHighlight: { fontSize: 11, color: '#1F5C8C', fontWeight: '700', textTransform: 'uppercase' },
  metricValueHighlight: { fontSize: 20, fontWeight: '900', color: '#16283D' },

  suggestionBox: { flexDirection: 'row', backgroundColor: '#F0FDF4', padding: 10, borderRadius: 10, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#DCFCE7' },
  suggestionText: { fontSize: 12, color: '#166534', flex: 1, lineHeight: 16, fontWeight: '600' },

  searchBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#16283D' },

  productRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productRowSelected: { borderWidth: 1.5, borderColor: '#1F5C8C', backgroundColor: '#F4F8FB' },
  productName: { fontSize: 14, fontWeight: '700', color: '#16283D' },
  productCategory: { fontSize: 12, color: '#5B7184', marginTop: 2 },
  actionButtonBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF2F8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 2,
  },
  actionButtonText: { fontSize: 11, fontWeight: '700', color: '#1F5C8C' },
});