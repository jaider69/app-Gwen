
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/AppBackground';
import colors from '@/constants/colors';
import { useProducts } from '@/src/presentation/context/ProductContext';

const G = colors.brand;
const SURFACE = colors.light;

// Billetes colombianos
const BILLETES_COLOMBIA = [
  {
    label: '$2.000',
    value: 2000,
    image: 'https://dijwrrmcsekjqjxbevfc.supabase.co/storage/v1/object/public/img_billetes/2mil.jpg',
  },
  {
    label: '$5.000',
    value: 5000,
    image: 'https://dijwrrmcsekjqjxbevfc.supabase.co/storage/v1/object/public/img_billetes/5mil.jpg',
  },
  {
    label: '$10.000',
    value: 10000,
    image: 'https://dijwrrmcsekjqjxbevfc.supabase.co/storage/v1/object/public/img_billetes/10mil.jpg',
  },
  {
    label: '$20.000',
    value: 20000,
    image: 'https://dijwrrmcsekjqjxbevfc.supabase.co/storage/v1/object/public/img_billetes/20mil.jpg',
  },
  {
    label: '$50.000',
    value: 50000,
    image: 'https://dijwrrmcsekjqjxbevfc.supabase.co/storage/v1/object/public/img_billetes/50mil.jpg',
  },
  {
    label: '$100.000',
    value: 100000,
    image: 'https://dijwrrmcsekjqjxbevfc.supabase.co/storage/v1/object/public/img_billetes/100mil.jpg',
  },
];

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams();

  const { recordMultipleSale } = useProducts();

  // Información recibida desde la pantalla de ventas
  const totalVenta = useMemo(() => {
    const value = Number(
      Array.isArray(params.total) ? params.total[0] : params.total
    );

    return Number.isFinite(value) ? value : 0;
  }, [params.total]);

  const cartItems = useMemo(() => {
    try {
      const items = params.items
        ? JSON.parse(
            String(
              Array.isArray(params.items)
                ? params.items[0]
                : params.items
            )
          )
        : [];

      return Array.isArray(items) ? items : [];
    } catch {
      return [];
    }
  }, [params.items]);

  // Estados
  const [billetesCount, setBilletesCount] = useState<
    Record<number, number>
  >({});

  const [manualAmount, setManualAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Total de billetes seleccionados
  const totalBilletes = useMemo(() => {
    return Object.entries(billetesCount).reduce(
      (acc, [value, count]) => acc + Number(value) * count,
      0
    );
  }, [billetesCount]);

  // Dinero ingresado manualmente
  const dineroManualNum = Number(manualAmount || 0);

  // Total de dinero recibido
  const dineroRecibidoTotal =
    totalBilletes + dineroManualNum;

  // Cálculo del cambio y dinero faltante
  const diferencia = dineroRecibidoTotal - totalVenta;

  const cambioADevolver =
    diferencia > 0 ? diferencia : 0;

  const dineroFaltante =
    diferencia < 0 ? Math.abs(diferencia) : 0;

  const esPagoExacto =
    diferencia === 0 && dineroRecibidoTotal > 0;

  const esPagoSuficiente =
    dineroRecibidoTotal >= totalVenta && totalVenta > 0;

  // Agregar billete
  const handleAddBillete = (value: number) => {
    setBilletesCount((prev) => ({
      ...prev,
      [value]: (prev[value] || 0) + 1,
    }));
  };

  // Restar billete
  const handleRemoveBillete = (value: number) => {
    setBilletesCount((prev) => {
      const current = prev[value] || 0;

      if (current <= 1) {
        const copy = { ...prev };
        delete copy[value];
        return copy;
      }

      return {
        ...prev,
        [value]: current - 1,
      };
    });
  };

  // Limpiar todos los valores
  const handleClearAll = () => {
    setBilletesCount({});
    setManualAmount('');
  };

  // Formato de moneda colombiana
  const formatCOP = (value: number) => {
    return `$${value.toLocaleString('es-CO')}`;
  };

  // Confirmar y registrar venta
  const handleConfirmPayment = async () => {
    if (isSubmitting) return;

    if (!esPagoSuficiente) {
      Alert.alert(
        'Pago insuficiente',
        'El dinero recibido no alcanza para completar la venta.'
      );
      return;
    }

    if (cartItems.length === 0) {
      Alert.alert(
        'Carrito vacío',
        'No se encontraron productos para registrar la venta.'
      );
      return;
    }

    setIsSubmitting(true);

    try {
      await recordMultipleSale(cartItems);

      Alert.alert(
        '¡Venta registrada!',
        `Pago confirmado correctamente.\n\nTotal de la venta: ${formatCOP(totalVenta)}\nDinero recibido: ${formatCOP(dineroRecibidoTotal)}\nCambio a devolver: ${formatCOP(cambioADevolver)}`,
        [
          {
            text: 'Listo',
            onPress: () => {
              router.replace('/dashboard');
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        'Error al registrar',
        error?.message || 'No se pudo guardar la venta.'
      );

      setIsSubmitting(false);
    }
  };

  return (
    <AppBackground>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 14,
            paddingBottom: insets.bottom + 28,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Encabezado */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={[
              styles.back,
              {
                backgroundColor: G.onGradientGlassBg,
                borderColor: G.onGradientGlassBorder,
              },
            ]}
          >
            <Feather
              name="arrow-left"
              size={20}
              color={G.onGradientText}
            />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.eyebrow,
                { color: G.onGradientTextMuted },
              ]}
            >
              FINALIZAR VENTA
            </Text>

            <Text
              style={[
                styles.title,
                { color: G.onGradientText },
              ]}
            >
              Cobro y Cambio
            </Text>
          </View>
        </View>

        {/* Total de la venta */}
        <View
          style={[
            styles.totalCard,
            { backgroundColor: SURFACE.card },
          ]}
        >
          <Text
            style={[
              styles.totalLabel,
              { color: SURFACE.mutedForeground },
            ]}
          >
            TOTAL A PAGAR
          </Text>

          <Text
            style={[
              styles.totalValue,
              { color: SURFACE.primary },
            ]}
          >
            {formatCOP(totalVenta)}
          </Text>
        </View>

        {/* Selección de billetes */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text
              style={[
                styles.sectionTitle,
                { color: G.onGradientText },
              ]}
            >
              1. Billetes recibidos
            </Text>

            {Object.keys(billetesCount).length > 0 && (
              <Pressable
                onPress={() => setBilletesCount({})}
                style={styles.clearBadge}
              >
                <Text style={styles.clearBadgeText}>
                  Limpiar billetes
                </Text>
              </Pressable>
            )}
          </View>

          <Text
            style={[
              styles.sectionSubtitle,
              { color: G.onGradientTextMuted },
            ]}
          >
            Toca para sumar billetes. Mantén presionado para restar uno.
          </Text>

          <View style={styles.billetesGrid}>
            {BILLETES_COLOMBIA.map((billete) => {
              const count =
                billetesCount[billete.value] || 0;

              return (
                <Pressable
                  key={billete.value}
                  style={[
                    styles.billeteBox,
                    { backgroundColor: SURFACE.card },
                    count > 0 && {
                      borderColor: SURFACE.primary,
                      backgroundColor: '#EAF2F8',
                    },
                  ]}
                  onPress={() =>
                    handleAddBillete(billete.value)
                  }
                  onLongPress={() =>
                    handleRemoveBillete(billete.value)
                  }
                >
                  <Image
                    source={{ uri: billete.image }}
                    style={styles.billeteRealImage}
                    resizeMode="contain"
                  />

                  <Text
                    style={[
                      styles.billeteLabel,
                      { color: SURFACE.cardForeground },
                    ]}
                  >
                    {billete.label}
                  </Text>

                  {count > 0 && (
                    <View
                      style={[
                        styles.badgeCount,
                        { backgroundColor: SURFACE.primary },
                      ]}
                    >
                      <Text style={styles.badgeText}>
                        {count}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Entrada manual */}
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              { color: G.onGradientText },
            ]}
          >
            2. Otro valor o monedas (Opcional)
          </Text>

          <View
            style={[
              styles.inputContainer,
              { backgroundColor: SURFACE.card },
            ]}
          >
            <Text
              style={[
                styles.currencySymbol,
                { color: SURFACE.primary },
              ]}
            >
              $
            </Text>

            <TextInput
              style={[
                styles.manualInput,
                { color: SURFACE.foreground },
              ]}
              placeholder="0"
              placeholderTextColor={SURFACE.mutedForeground}
              keyboardType="number-pad"
              value={manualAmount}
              onChangeText={(txt) =>
                setManualAmount(txt.replace(/[^\d]/g, ''))
              }
            />

            {manualAmount.length > 0 && (
              <Pressable
                onPress={() => setManualAmount('')}
                style={styles.clearInputBtn}
              >
                <Feather
                  name="x-circle"
                  size={18}
                  color={SURFACE.mutedForeground}
                />
              </Pressable>
            )}
          </View>
        </View>

        {/* Resumen del pago */}
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: SURFACE.card },
          ]}
        >
          <View style={styles.summaryRow}>
            <Text
              style={[
                styles.summaryRowLabel,
                { color: SURFACE.mutedForeground },
              ]}
            >
              Dinero total recibido:
            </Text>

            <Text
              style={[
                styles.summaryRowValue,
                { color: SURFACE.cardForeground },
              ]}
            >
              {formatCOP(dineroRecibidoTotal)}
            </Text>
          </View>

          <View style={styles.divider} />

          {esPagoExacto ? (
            <View style={styles.resultBoxSuccess}>
              <Feather
                name="check-circle"
                size={20}
                color="#10B981"
              />

              <Text style={styles.resultTextSuccess}>
                ¡Pago exacto! Cambio: $0
              </Text>
            </View>
          ) : esPagoSuficiente ? (
            <View style={styles.resultBoxChange}>
              <Text style={styles.changeLabel}>
                CAMBIO A DEVOLVER
              </Text>

              <Text style={styles.changeValue}>
                {formatCOP(cambioADevolver)}
              </Text>
            </View>
          ) : (
            <View style={styles.resultBoxWarning}>
              <Feather
                name="alert-circle"
                size={20}
                color="#D97706"
              />

              <Text style={styles.resultTextWarning}>
                Faltan{' '}
                <Text style={{ fontWeight: '800' }}>
                  {formatCOP(dineroFaltante)}
                </Text>{' '}
                para completar el pago.
              </Text>
            </View>
          )}
        </View>

        {/* Botones finales */}
        <View style={styles.actionsContainer}>
          <Pressable
            onPress={handleClearAll}
            style={[
              styles.resetButton,
              {
                backgroundColor: G.onGradientGlassBg,
                borderColor: G.onGradientGlassBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.resetButtonText,
                { color: G.onGradientText },
              ]}
            >
              Limpiar
            </Text>
          </Pressable>

          <Pressable
            disabled={!esPagoSuficiente || isSubmitting}
            onPress={handleConfirmPayment}
            style={[
              styles.confirmButton,
              {
                backgroundColor: esPagoSuficiente
                  ? '#10B981'
                  : '#94A3B8',
                opacity:
                  !esPagoSuficiente || isSubmitting
                    ? 0.55
                    : 1,
              },
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator
                color="#FFFFFF"
                size="small"
              />
            ) : (
              <>
                <Text style={styles.confirmButtonText}>
                  Confirmar pago
                </Text>

                <Feather
                  name="check"
                  size={19}
                  color="#FFFFFF"
                />
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </AppBackground>
  );
}

// Estilos
const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    gap: 20,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  back: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
  },

  totalCard: {
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    gap: 4,
  },

  totalLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },

  totalValue: {
    fontSize: 32,
    fontWeight: '800',
  },

  section: {
    gap: 10,
  },

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },

  sectionSubtitle: {
    fontSize: 12,
  },

  clearBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },

  clearBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  billetesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  billeteBox: {
    width: '31%',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },

    billeteRealImage: {
    width: 100,
    height: 40,
    borderRadius: 8,
    marginBottom: 8,
   },

  billeteLabel: {
    fontSize: 14,
    fontWeight: '800',
  },

  badgeCount: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },

  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
  },

  currencySymbol: {
    fontSize: 18,
    fontWeight: '800',
    marginRight: 8,
  },

  manualInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
  },

  clearInputBtn: {
    padding: 4,
  },

  summaryCard: {
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },

  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  summaryRowLabel: {
    fontSize: 14,
    fontWeight: '600',
  },

  summaryRowValue: {
    fontSize: 17,
    fontWeight: '800',
  },

  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },

  resultBoxSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },

  resultTextSuccess: {
    color: '#065F46',
    fontWeight: '700',
    fontSize: 14,
  },

  resultBoxChange: {
    backgroundColor: '#EAF2F8',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1F5C8C',
  },

  changeLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1F5C8C',
    letterSpacing: 0.5,
  },

  changeValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#16283D',
    marginTop: 2,
  },

  resultBoxWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },

  resultTextWarning: {
    color: '#92400E',
    fontSize: 13,
    flex: 1,
  },

  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },

  resetButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
  },

  resetButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },

  confirmButton: {
    flex: 2,
    borderRadius: 16,
    height: 54,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },

  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
