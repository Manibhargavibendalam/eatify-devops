import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "../components/TopBar";
import { API_URL } from "../api";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { 
  FiArrowLeft, FiCheckCircle, FiCreditCard, FiDollarSign, 
  FiMapPin, FiChevronRight, FiPlus, FiHome, FiBriefcase 
} from "react-icons/fi";

// PayPal Client ID from environment variables
const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID;

// Debug: Print PayPal Client ID to console
console.log("PayPal Client ID (runtime):", PAYPAL_CLIENT_ID);


const Payment = () => {
  const [user] = useState(() => localStorage.getItem("user"));

  const [cart] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("cart") || "[]"
      );
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [paymentMethod, setPaymentMethod] = useState("paypal");
  const [processing, setProcessing] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState(() => {
    if (!user) return [];

    try {
      const saved = JSON.parse(
        localStorage.getItem(`addresses_${user}`) || "[]"
      );
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [selectedAddress, setSelectedAddress] = useState(
    () => savedAddresses[0] || null
  );
  const [showAddressSelector, setShowAddressSelector] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    name: "",
    phone: "",
    street: "",
    city: "",
    pincode: "",
    type: "home",
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    if (cart.length === 0) {
      navigate("/cart");
    }
  }, [navigate, user, cart.length]);

  const getSubtotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const deliveryFee = 40;
  const platformFee = 5;
  const gstCharges = Math.round(getSubtotal() * 0.05);
  const totalAmount = getSubtotal() + deliveryFee + platformFee + gstCharges;

  const DEMO_MODE = true;

  const handlePaymentSuccess = async (paymentId) => {
    try {
      localStorage.removeItem("cart");

      // Format items for the backend
      const formattedItems = cart.map(item => ({
        name: item.productName || item.name,
        productName: item.productName || item.name,
        quantity: item.quantity,
        price: item.price,
        firmId: item.firmId || null,
        image: item.image || null
      }));

      const order = {
        id: `ORD${Date.now()}`,
        paymentId: paymentId || `COD${Date.now()}`,
        items: formattedItems,
        total: totalAmount,
        address: selectedAddress,
        date: new Date().toISOString(),
        status: "Confirmed",
        userEmail: user,
        paymentMethod: paymentMethod,
      };

      // Try to save order to database
      try {
        const response = await fetch(`${API_URL}/order/customer/create`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(order),
        });

        const data = await response.json();
        if (response.ok) {
          console.log("Order saved to database successfully:", data);
        } else {
          console.log("Failed to save to database:", data);
        }
      } catch (apiError) {
        console.log("Backend not available, saving to localStorage only:", apiError);
      }

      // Also save to localStorage as backup
      const orders = JSON.parse(localStorage.getItem(`orders_${user}`) || "[]");
      orders.push(order);
      localStorage.setItem(`orders_${user}`, JSON.stringify(orders));

      setProcessing(false);
      setOrderPlaced(true);
    } catch (error) {
      console.error("Error placing order:", error);
      setProcessing(false);
      alert("Failed to place order. Please try again.");
    }
  };

  const handlePlaceOrder = () => {
    if (!selectedAddress) {
      alert("Please select a delivery address");
      return;
    }

    setProcessing(true);
    handlePaymentSuccess(null);
  };

  const handleAddNewAddress = (e) => {
    e.preventDefault();

    if (!newAddress.name || !newAddress.phone || !newAddress.street || !newAddress.city || !newAddress.pincode) {
      alert("Please fill in all fields");
      return;
    }

    if (newAddress.phone.length !== 10) {
      alert("Please enter a valid 10-digit phone number");
      return;
    }

    const updatedAddresses = [...savedAddresses, newAddress];
    localStorage.setItem(`addresses_${user}`, JSON.stringify(updatedAddresses));
    setSavedAddresses(updatedAddresses);
    setSelectedAddress(newAddress);
    setShowAddressForm(false);
    setShowAddressSelector(false);
    setNewAddress({ name: "", phone: "", street: "", city: "", pincode: "", type: "home" });
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "home": return <FiHome size={16} />;
      case "work": return <FiBriefcase size={16} />;
      default: return <FiMapPin size={16} />;
    }
  };

  // Order Success Screen
  if (orderPlaced) {
    return (
      <>
        <TopBar />
        <div className="payment-page">
          <div className="order-success">
            <div className="success-icon">
              <FiCheckCircle size={80} />
            </div>
            <h1>Order Placed Successfully!</h1>
            <p>Your delicious food is being prepared</p>
            <div className="order-details">
              <p><strong>Estimated Delivery:</strong> 30-40 minutes</p>
              <p><strong>Delivery Address:</strong></p>
              <p>{selectedAddress?.street}, {selectedAddress?.city} - {selectedAddress?.pincode}</p>
            </div>
            <div className="success-buttons">
              <button className="view-orders-btn" onClick={() => navigate("/orders")}>
                View My Orders
              </button>
              <button className="home-btn" onClick={() => navigate("/")}>
                Back to Home
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar />
      <div className="payment-page">
        <div className="payment-container">
          <div className="payment-header">
            <button className="back-btn" onClick={() => navigate("/cart")}>
              <FiArrowLeft /> Back
            </button>
            <h1>Checkout</h1>
          </div>

          <div className="payment-content">
            <div className="payment-form-section">
              {/* Delivery Address Section - Click to expand */}
              <div className="checkout-section">
                <div 
                  className="section-header clickable"
                  onClick={() => setShowAddressSelector(!showAddressSelector)}
                >
                  <div className="section-title">
                    <FiMapPin className="section-icon" />
                    <span>Delivery Address</span>
                  </div>
                  <FiChevronRight className={`chevron ${showAddressSelector ? 'open' : ''}`} />
                </div>

                {/* Selected Address Preview */}
                {selectedAddress && !showAddressSelector && (
                  <div className="selected-address-preview">
                    <div className="address-type-badge">
                      {getTypeIcon(selectedAddress.type)}
                      <span>{selectedAddress.type || "Home"}</span>
                    </div>
                    <p className="preview-name">{selectedAddress.name}</p>
                    <p className="preview-text">
                      {selectedAddress.street}, {selectedAddress.city} - {selectedAddress.pincode}
                    </p>
                    <p className="preview-phone">Phone: {selectedAddress.phone}</p>
                  </div>
                )}

                {/* No Address */}
                {!selectedAddress && !showAddressSelector && (
                  <div 
                    className="no-address-preview"
                    onClick={() => setShowAddressSelector(true)}
                  >
                    <FiPlus />
                    <span>Add delivery address</span>
                  </div>
                )}

                {/* Address Selector Dropdown */}
                {showAddressSelector && (
                  <div className="address-selector">
                    {savedAddresses.length > 0 && (
                      <div className="address-list">
                        {savedAddresses.map((addr, index) => (
                          <div
                            key={index}
                            className={`address-option ${selectedAddress === addr ? 'selected' : ''}`}
                            onClick={() => {
                              setSelectedAddress(addr);
                              setShowAddressSelector(false);
                            }}
                          >
                            <div className="address-option-radio">
                              <span className={`radio ${selectedAddress === addr ? 'checked' : ''}`}></span>
                            </div>
                            <div className="address-option-content">
                              <div className="address-option-type">
                                {getTypeIcon(addr.type)}
                                <span>{addr.type || "Home"}</span>
                              </div>
                              <p className="address-option-name">{addr.name}</p>
                              <p className="address-option-text">
                                {addr.street}, {addr.city} - {addr.pincode}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add New Address Button */}
                    {!showAddressForm && (
                      <button
                        className="add-new-address-btn"
                        onClick={() => setShowAddressForm(true)}
                      >
                        <FiPlus /> Add New Address
                      </button>
                    )}

                    {/* New Address Form */}
                    {showAddressForm && (
                      <form className="inline-address-form" onSubmit={handleAddNewAddress}>
                        <h4>Add New Address</h4>
                        
                        <div className="address-type-selector">
                          {["home", "work", "other"].map((type) => (
                            <label
                              key={type}
                              className={`type-option ${newAddress.type === type ? "active" : ""}`}
                              onClick={() => setNewAddress({ ...newAddress, type })}
                            >
                              {type === "home" ? <FiHome /> : type === "work" ? <FiBriefcase /> : <FiMapPin />}
                              <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
                            </label>
                          ))}
                        </div>

                        <div className="form-row">
                          <input
                            type="text"
                            placeholder="Full Name"
                            value={newAddress.name}
                            onChange={(e) => setNewAddress({ ...newAddress, name: e.target.value })}
                            required
                          />
                          <input
                            type="tel"
                            placeholder="Phone Number"
                            value={newAddress.phone}
                            onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                            required
                          />
                        </div>

                        <input
                          type="text"
                          placeholder="Street Address"
                          value={newAddress.street}
                          onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                          required
                        />

                        <div className="form-row">
                          <input
                            type="text"
                            placeholder="City"
                            value={newAddress.city}
                            onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                            required
                          />
                          <input
                            type="text"
                            placeholder="Pincode"
                            value={newAddress.pincode}
                            onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                            required
                          />
                        </div>

                        <div className="form-buttons">
                          <button type="button" className="cancel-btn" onClick={() => setShowAddressForm(false)}>
                            Cancel
                          </button>
                          <button type="submit" className="save-btn">
                            Save Address
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {/* Payment Method Section */}
              <div className="checkout-section">
                <div className="section-header">
                  <div className="section-title">
                    <FiCreditCard className="section-icon" />
                    <span>Payment Method</span>
                  </div>
                </div>

                <div className="payment-options">
                  <label 
                    className={`payment-option ${paymentMethod === 'paypal' ? 'selected' : ''}`}
                    onClick={() => setPaymentMethod('paypal')}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value="paypal"
                      checked={paymentMethod === 'paypal'}
                      onChange={() => setPaymentMethod('paypal')}
                    />
                    <div className="option-content">
                      <img 
                        src="https://www.paypalobjects.com/webstatic/mktg/logo/pp_cc_mark_37x23.jpg" 
                        alt="PayPal" 
                        style={{ width: 40, height: 'auto' }}
                      />
                      <div>
                        <strong>PayPal</strong>
                        <span>Safe & secure payment</span>
                      </div>
                    </div>
                  </label>

                  <label 
                    className={`payment-option ${paymentMethod === 'cod' ? 'selected' : ''}`}
                    onClick={() => setPaymentMethod('cod')}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value="cod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                    />
                    <div className="option-content">
                      <FiDollarSign size={22} />
                      <div>
                        <strong>Cash on Delivery</strong>
                        <span>Pay when order arrives</span>
                      </div>
                    </div>
                  </label>
                </div>

                {/* PayPal Buttons */}
                {paymentMethod === 'paypal' && selectedAddress && (
                  <div className="paypal-button-container" style={{ marginTop: '20px' }}>
                    <PayPalScriptProvider options={{ 
                      "client-id": PAYPAL_CLIENT_ID,
                      currency: "USD"
                    }}>
                      <PayPalButtons
                        style={{ 
                          layout: "vertical",
                          color: "gold",
                          shape: "rect",
                          label: "paypal"
                        }}
                        disabled={processing}
                        createOrder={(data, actions) => {
                          // Convert INR to USD (approximate rate: 1 USD = 83 INR)
                          const usdAmount = (totalAmount / 83).toFixed(2);
                          return actions.order.create({
                            purchase_units: [
                              {
                                description: `Eatify Order - ${cart.length} items`,
                                amount: {
                                  value: usdAmount,
                                  currency_code: "USD"
                                }
                              }
                            ]
                          });
                        }}
                        onApprove={async (data, actions) => {
                          setProcessing(true);
                          try {
                            const details = await actions.order.capture();
                            console.log("PayPal payment successful:", details);
                            handlePaymentSuccess(details.id);
                          } catch (err) {
                            console.error("PayPal capture error:", err);
                            setProcessing(false);
                            alert("Payment failed. Please try again.");
                          }
                        }}
                        onError={(err) => {
                          console.error("PayPal error:", err);
                          alert("PayPal encountered an error. Please try again.");
                        }}
                        onCancel={() => {
                          console.log("PayPal payment cancelled");
                        }}
                      />
                    </PayPalScriptProvider>
                  </div>
                )}

                {paymentMethod === 'paypal' && !selectedAddress && (
                  <p style={{ color: '#ff6b6b', fontSize: '14px', marginTop: '10px' }}>
                    Please select a delivery address first
                  </p>
                )}
              </div>

              {/* Place Order Button - Only for COD */}
              {paymentMethod === 'cod' && (
                <button
                  className="place-order-btn"
                  onClick={handlePlaceOrder}
                  disabled={processing || !selectedAddress}
                >
                  {processing ? (
                    <span className="processing">
                      <span className="spinner"></span>
                      Processing...
                    </span>
                  ) : (
                    `Place Order • ₹${totalAmount}`
                  )}
                </button>
              )}
            </div>

            {/* Order Summary */}
            <div className="order-summary">
              <h3>Order Summary</h3>

              <div className="summary-items">
                {cart.map((item) => (
                  <div className="summary-item" key={item._id}>
                    <span className="item-name">
                      {item.productName} × {item.quantity}
                    </span>
                    <span className="item-price">₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>

              <div className="summary-divider"></div>

              <div className="summary-row">
                <span>Item Total</span>
                <span>₹{getSubtotal()}</span>
              </div>
              <div className="summary-row">
                <span>Delivery Fee</span>
                <span>₹{deliveryFee}</span>
              </div>
              <div className="summary-row">
                <span>Platform Fee</span>
                <span>₹{platformFee}</span>
              </div>
              <div className="summary-row">
                <span>GST & Charges</span>
                <span>₹{gstCharges}</span>
              </div>

              <div className="summary-total">
                <span>Total Amount</span>
                <span>₹{totalAmount}</span>
              </div>

              <div className="secure-badge">
                🔒 100% Secure Payment
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Payment;
