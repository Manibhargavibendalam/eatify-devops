import React, { useState } from "react";
import PayPalButton from "./PayPalButton";
import { API_URL } from "../api";

const Checkout = ({ cartItems = [], firmId, onOrderComplete, onClose }) => {
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [orderId, setOrderId] = useState(null);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + item.price * (item.quantity || 1),
    0
  );

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCustomerInfo((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const validateForm = () => {
    if (!customerInfo.name.trim()) {
      setError("Please enter your name");
      return false;
    }
    if (!customerInfo.phone.trim() || customerInfo.phone.length < 10) {
      setError("Please enter a valid phone number");
      return false;
    }
    if (!customerInfo.address.trim()) {
      setError("Please enter your delivery address");
      return false;
    }
    if (cartItems.length === 0) {
      setError("Your cart is empty");
      return false;
    }
    return true;
  };

  const createOrder = async (paymentMethodType) => {
    try {
      const response = await fetch(`${API_URL}/order/${firmId}/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: customerInfo.name,
          customerPhone: customerInfo.phone,
          customerAddress: customerInfo.address,
          items: cartItems.map((item) => ({
            productId: item._id,
            productName: item.productName,
            quantity: item.quantity || 1,
            price: item.price,
          })),
          totalAmount: totalAmount,
          paymentMethod: paymentMethodType,
        }),
      });

      const data = await response.json();
      if (data.success || data.order) {
        return data.order;
      } else {
        throw new Error(data.message || "Failed to create order");
      }
    } catch (err) {
      throw err;
    }
  };

  const handleCODPayment = async () => {
    if (!validateForm()) return;

    setLoading(true);
    setError("");

    try {
      const order = await createOrder("cod");
      setSuccess("Order placed successfully! Pay on delivery.");
      setOrderPlaced(true);
      if (onOrderComplete) onOrderComplete(order);
    } catch (err) {
      setError(err.message || "Failed to place order");
    } finally {
      setLoading(false);
    }
  };

  const handlePayPalInit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    setError("");

    try {
      const order = await createOrder("paypal");
      setOrderId(order._id);
      setOrderPlaced(true);
    } catch (err) {
      setError(err.message || "Failed to create order");
    } finally {
      setLoading(false);
    }
  };

  const handlePayPalSuccess = (result) => {
    setSuccess("Payment successful! Your order has been confirmed.");
    if (onOrderComplete) onOrderComplete(result.order);
  };

  const handlePayPalError = (err) => {
    setError("Payment failed. Please try again or choose a different payment method.");
    console.error("PayPal error:", err);
  };

  const styles = {
    overlay: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(0, 0, 0, 0.6)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 1000,
    },
    container: {
      backgroundColor: "#fff",
      borderRadius: "12px",
      padding: "30px",
      maxWidth: "500px",
      width: "90%",
      maxHeight: "90vh",
      overflowY: "auto",
      boxShadow: "0 10px 40px rgba(0, 0, 0, 0.2)",
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: "20px",
      borderBottom: "2px solid #f0f0f0",
      paddingBottom: "15px",
    },
    title: {
      fontSize: "24px",
      fontWeight: "600",
      color: "#1f2937",
      margin: 0,
    },
    closeBtn: {
      background: "none",
      border: "none",
      fontSize: "28px",
      cursor: "pointer",
      color: "#6b7280",
    },
    section: {
      marginBottom: "20px",
    },
    sectionTitle: {
      fontSize: "16px",
      fontWeight: "600",
      color: "#374151",
      marginBottom: "12px",
    },
    input: {
      width: "100%",
      padding: "12px",
      border: "1px solid #d1d5db",
      borderRadius: "8px",
      fontSize: "14px",
      marginBottom: "12px",
      boxSizing: "border-box",
    },
    textarea: {
      width: "100%",
      padding: "12px",
      border: "1px solid #d1d5db",
      borderRadius: "8px",
      fontSize: "14px",
      minHeight: "80px",
      resize: "vertical",
      boxSizing: "border-box",
    },
    cartItem: {
      display: "flex",
      justifyContent: "space-between",
      padding: "10px 0",
      borderBottom: "1px solid #f0f0f0",
    },
    itemName: {
      color: "#374151",
      fontSize: "14px",
    },
    itemPrice: {
      color: "#059669",
      fontWeight: "600",
    },
    total: {
      display: "flex",
      justifyContent: "space-between",
      padding: "15px 0",
      borderTop: "2px solid #e5e7eb",
      marginTop: "10px",
    },
    totalLabel: {
      fontSize: "18px",
      fontWeight: "600",
      color: "#1f2937",
    },
    totalAmount: {
      fontSize: "20px",
      fontWeight: "700",
      color: "#059669",
    },
    paymentOptions: {
      display: "flex",
      gap: "10px",
      marginBottom: "15px",
    },
    paymentOption: {
      flex: 1,
      padding: "15px",
      border: "2px solid #e5e7eb",
      borderRadius: "8px",
      cursor: "pointer",
      textAlign: "center",
      transition: "all 0.2s",
    },
    paymentOptionActive: {
      borderColor: "#3b82f6",
      backgroundColor: "#eff6ff",
    },
    codBtn: {
      width: "100%",
      padding: "15px",
      backgroundColor: "#059669",
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      fontSize: "16px",
      fontWeight: "600",
      cursor: "pointer",
      transition: "background-color 0.2s",
    },
    codBtnDisabled: {
      backgroundColor: "#9ca3af",
      cursor: "not-allowed",
    },
    error: {
      backgroundColor: "#fef2f2",
      color: "#dc2626",
      padding: "12px",
      borderRadius: "8px",
      marginBottom: "15px",
      fontSize: "14px",
    },
    success: {
      backgroundColor: "#f0fdf4",
      color: "#059669",
      padding: "12px",
      borderRadius: "8px",
      marginBottom: "15px",
      fontSize: "14px",
      textAlign: "center",
    },
  };

  if (success) {
    return (
      <div style={styles.overlay}>
        <div style={styles.container}>
          <div style={{ textAlign: "center", padding: "40px 20px" }}>
            <div style={{ fontSize: "60px", marginBottom: "20px" }}>✅</div>
            <h2 style={{ color: "#059669", marginBottom: "15px" }}>Order Confirmed!</h2>
            <p style={{ color: "#6b7280", marginBottom: "25px" }}>{success}</p>
            <button
              onClick={onClose}
              style={{
                ...styles.codBtn,
                backgroundColor: "#3b82f6",
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.overlay}>
      <div style={styles.container}>
        <div style={styles.header}>
          <h2 style={styles.title}>Checkout</h2>
          <button style={styles.closeBtn} onClick={onClose}>
            ×
          </button>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        {/* Customer Information */}
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>📍 Delivery Information</h3>
          <input
            type="text"
            name="name"
            placeholder="Full Name"
            value={customerInfo.name}
            onChange={handleInputChange}
            style={styles.input}
            disabled={orderPlaced}
          />
          <input
            type="tel"
            name="phone"
            placeholder="Phone Number"
            value={customerInfo.phone}
            onChange={handleInputChange}
            style={styles.input}
            disabled={orderPlaced}
          />
          <textarea
            name="address"
            placeholder="Delivery Address"
            value={customerInfo.address}
            onChange={handleInputChange}
            style={styles.textarea}
            disabled={orderPlaced}
          />
        </div>

        {/* Order Summary */}
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>🛒 Order Summary</h3>
          {cartItems.map((item, index) => (
            <div key={item._id || index} style={styles.cartItem}>
              <span style={styles.itemName}>
                {item.productName} x{item.quantity || 1}
              </span>
              <span style={styles.itemPrice}>
                ₹{(item.price * (item.quantity || 1)).toFixed(2)}
              </span>
            </div>
          ))}
          <div style={styles.total}>
            <span style={styles.totalLabel}>Total</span>
            <span style={styles.totalAmount}>₹{totalAmount.toFixed(2)}</span>
          </div>
        </div>

        {/* Payment Method Selection */}
        {!orderPlaced && (
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>💳 Payment Method</h3>
            <div style={styles.paymentOptions}>
              <div
                style={{
                  ...styles.paymentOption,
                  ...(paymentMethod === "cod" ? styles.paymentOptionActive : {}),
                }}
                onClick={() => setPaymentMethod("cod")}
              >
                <div style={{ fontSize: "24px", marginBottom: "5px" }}>💵</div>
                <div style={{ fontWeight: "600" }}>Cash on Delivery</div>
              </div>
              <div
                style={{
                  ...styles.paymentOption,
                  ...(paymentMethod === "paypal" ? styles.paymentOptionActive : {}),
                }}
                onClick={() => setPaymentMethod("paypal")}
              >
                <div style={{ fontSize: "24px", marginBottom: "5px" }}>💳</div>
                <div style={{ fontWeight: "600" }}>PayPal</div>
              </div>
            </div>
          </div>
        )}

        {/* Payment Actions */}
        <div style={styles.section}>
          {paymentMethod === "cod" && !orderPlaced && (
            <button
              onClick={handleCODPayment}
              style={{
                ...styles.codBtn,
                ...(loading ? styles.codBtnDisabled : {}),
              }}
              disabled={loading}
            >
              {loading ? "Placing Order..." : "Place Order (Cash on Delivery)"}
            </button>
          )}

          {paymentMethod === "paypal" && !orderPlaced && (
            <button
              onClick={handlePayPalInit}
              style={{
                ...styles.codBtn,
                backgroundColor: "#0070ba",
                ...(loading ? styles.codBtnDisabled : {}),
              }}
              disabled={loading}
            >
              {loading ? "Creating Order..." : "Proceed to PayPal Payment"}
            </button>
          )}

          {paymentMethod === "paypal" && orderPlaced && orderId && (
            <div>
              <p style={{ textAlign: "center", marginBottom: "15px", color: "#6b7280" }}>
                Complete your payment with PayPal:
              </p>
              <PayPalButton
                amount={totalAmount}
                currency="USD"
                orderId={orderId}
                onSuccess={handlePayPalSuccess}
                onError={handlePayPalError}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Checkout;
