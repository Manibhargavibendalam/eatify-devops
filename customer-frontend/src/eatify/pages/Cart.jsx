import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import TopBar from "../components/TopBar";
import { FiTrash2, FiPlus, FiMinus, FiArrowLeft, FiShoppingBag } from "react-icons/fi";
import { API_URL } from "../api";

const Cart = () => {
  const [cart, setCart] = useState([]);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const savedCart = JSON.parse(localStorage.getItem("cart") || "[]");
    const storedUser = localStorage.getItem("user");
    setCart(savedCart);
    setUser(storedUser);
  }, []);

  const updateCart = (newCart) => {
    setCart(newCart);
    localStorage.setItem("cart", JSON.stringify(newCart));
  };

  const increaseQuantity = (productId) => {
    const newCart = cart.map((item) =>
      item._id === productId ? { ...item, quantity: item.quantity + 1 } : item
    );
    updateCart(newCart);
  };

  const decreaseQuantity = (productId) => {
    const item = cart.find((item) => item._id === productId);
    if (item.quantity > 1) {
      const newCart = cart.map((item) =>
        item._id === productId ? { ...item, quantity: item.quantity - 1 } : item
      );
      updateCart(newCart);
    } else {
      removeItem(productId);
    }
  };

  const removeItem = (productId) => {
    const newCart = cart.filter((item) => item._id !== productId);
    updateCart(newCart);
  };

  const clearCart = () => {
    updateCart([]);
  };

  const getSubtotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const deliveryFee = cart.length > 0 ? 40 : 0;
  const platformFee = cart.length > 0 ? 5 : 0;
  const gstCharges = Math.round(getSubtotal() * 0.05);
  const totalAmount = getSubtotal() + deliveryFee + platformFee + gstCharges;

  const handleCheckout = () => {
    if (!user) {
      alert("Please login to place your order");
      navigate("/login");
      return;
    }
    navigate("/payment");
  };

  if (!user) {
    return (
      <>
        <TopBar />
        <div className="cart-page">
          <div className="cart-empty">
            <FiShoppingBag size={80} />
            <h2>Please login to view your cart</h2>
            <p>Login to see items you've added to your cart</p>
            <Link to="/login" className="login-btn">Login</Link>
          </div>
        </div>
      </>
    );
  }

  if (cart.length === 0) {
    return (
      <>
        <TopBar />
        <div className="cart-page">
          <div className="cart-empty">
            <FiShoppingBag size={80} />
            <h2>Your cart is empty</h2>
            <p>Looks like you haven't added anything to your cart yet</p>
            <Link to="/" className="browse-btn">Browse Restaurants</Link>
          </div>
        </div>
      </>
    );
  }

  // Group items by restaurant
  const groupedItems = cart.reduce((groups, item) => {
    const firmName = item.firmName || "Restaurant";
    if (!groups[firmName]) {
      groups[firmName] = [];
    }
    groups[firmName].push(item);
    return groups;
  }, {});

  return (
    <>
      <TopBar />
      <div className="cart-page">
        <div className="cart-container">
          <div className="cart-header">
            <button className="back-btn" onClick={() => navigate(-1)}>
              <FiArrowLeft /> Back
            </button>
            <h1>Your Cart</h1>
            <span className="item-count">{cart.length} item{cart.length > 1 ? 's' : ''}</span>
          </div>

          <div className="cart-content">
            <div className="cart-items">
              {Object.entries(groupedItems).map(([firmName, items]) => (
                <div className="restaurant-group" key={firmName}>
                  <div className="restaurant-header">
                    <h3>{firmName}</h3>
                  </div>
                  
                  {items.map((item) => (
                    <div className="cart-item" key={item._id}>
                      <div className="item-image">
                        <img
                          src={`${API_URL}/uploads/${item.image}`}
                          alt={item.productName}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "https://via.placeholder.com/80x80?text=Food";
                          }}
                        />
                      </div>
                      <div className="item-details">
                        <h4>{item.productName}</h4>
                        <p className="item-price">₹{item.price}</p>
                      </div>
                      <div className="item-actions">
                        <div className="quantity-control">
                          <button onClick={() => decreaseQuantity(item._id)}>
                            <FiMinus />
                          </button>
                          <span>{item.quantity}</span>
                          <button onClick={() => increaseQuantity(item._id)}>
                            <FiPlus />
                          </button>
                        </div>
                        <p className="item-total">₹{item.price * item.quantity}</p>
                        <button className="remove-btn" onClick={() => removeItem(item._id)}>
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

              <button className="clear-cart-btn" onClick={clearCart}>
                <FiTrash2 /> Clear Cart
              </button>
            </div>

            <div className="cart-summary">
              <h3>Bill Details</h3>
              
              <div className="bill-row">
                <span>Item Total</span>
                <span>₹{getSubtotal()}</span>
              </div>
              
              <div className="bill-row">
                <span>Delivery Fee</span>
                <span>₹{deliveryFee}</span>
              </div>
              
              <div className="bill-row">
                <span>Platform Fee</span>
                <span>₹{platformFee}</span>
              </div>
              
              <div className="bill-row">
                <span>GST and Restaurant Charges</span>
                <span>₹{gstCharges}</span>
              </div>
              
              <div className="bill-total">
                <span>To Pay</span>
                <span>₹{totalAmount}</span>
              </div>

              <button className="checkout-btn" onClick={handleCheckout}>
                Proceed to Checkout
              </button>

              <p className="secure-text">
                🔒 Secure checkout powered by Eatify
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Cart;
