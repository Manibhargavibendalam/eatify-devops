import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import TopBar from "../components/TopBar";
import { FiArrowLeft, FiPackage, FiMapPin, FiClock, FiCheckCircle, FiShoppingBag, FiRefreshCw } from "react-icons/fi";
import { API_URL } from "../api";

  const fetchOrdersFromDB = async (userEmail) => {
    try {
      const response = await fetch(`${API_URL}/order/customer/${userEmail}`);
      const data = await response.json();
      
      if (data.success && data.orders) {
        return data.orders.map(order => ({
          id: order.orderId || order._id,
          dbId: order._id,
          paymentId: order.paymentTransactionId,
          items: order.items,
          total: order.totalAmount,
          address: {
            name: order.customerName,
            phone: order.customerPhone,
            street: order.customerAddress,
            city: '',
            pincode: ''
          },
          date: order.createdAt || order.orderDate,
          status: order.status,
          userEmail: order.customerEmail,
          paymentMethod: order.paymentMethod
        }));
      }
      return [];
    } catch (error) {
      console.error("Error fetching orders from database:", error);
      return [];
    }
  };

  const loadOrders = async (userEmail) => {
    
    // Fetch from database
    const dbOrders = await fetchOrdersFromDB(userEmail);
    
    // Get localStorage orders
    const localOrders = JSON.parse(localStorage.getItem(`orders_${userEmail}`) || "[]");
    
    // Merge orders - DB orders take priority for status updates
    const mergedOrders = [...localOrders];
    
    dbOrders.forEach(dbOrder => {
      const existingIndex = mergedOrders.findIndex(
        local => local.id === dbOrder.id || local.id === dbOrder.dbId
      );
      
      if (existingIndex >= 0) {
        // Update local order with DB status
        mergedOrders[existingIndex] = {
          ...mergedOrders[existingIndex],
          status: dbOrder.status, // Use DB status (vendor updated)
          dbId: dbOrder.dbId
        };
      } else {
        // Add new order from DB
        mergedOrders.push(dbOrder);
      }
    });
    
    // Update localStorage with synced data
    localStorage.setItem(`orders_${userEmail}`, JSON.stringify(mergedOrders));
    
    // Sort by date - newest first
    const sortedOrders = mergedOrders.sort((a, b) => new Date(b.date) - new Date(a.date));
    return sortedOrders;
  };


const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [user] = useState(() => localStorage.getItem("user"));
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const handleRefresh = async () => {
    if (!user || refreshing) return;

    setRefreshing(true);

    try {
      const data = await loadOrders(user);
      setOrders(data);
    } catch (error) {
      console.error("Failed to refresh orders", error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    let active = true;

    async function refreshOrders() {
      try {
        const data = await loadOrders(user);

        if (active) {
          setOrders(data);
        }
      } catch (error) {
        console.error("Failed to load orders", error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    refreshOrders();

    const refreshInterval = setInterval(
      refreshOrders,
      30000
    );

    return () => {
      active = false;
      clearInterval(refreshInterval);
    };
  }, [navigate, user]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "confirmed":
        return "#60b246";
      case "preparing":
        return "#ff9800";
      case "out for delivery":
        return "#2196f3";
      case "delivered":
        return "#4caf50";
      case "cancelled":
        return "#f44336";
      default:
        return "#60b246";
    }
  };

  if (!user) {
    return null;
  }

  if (loading) {
    return (
      <>
        <TopBar />
        <div className="orders-page">
          <div className="orders-empty">
            <FiRefreshCw size={40} className="spinning" />
            <p>Loading your orders...</p>
          </div>
        </div>
        <style>{`
          .spinning {
            animation: spin 1s linear infinite;
          }
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </>
    );
  }

  if (orders.length === 0) {
    return (
      <>
        <TopBar />
        <div className="orders-page">
          <div className="orders-empty">
            <FiShoppingBag size={80} />
            <h2>No orders yet</h2>
            <p>Looks like you haven't placed any orders yet</p>
            <Link to="/" className="browse-btn">Browse Restaurants</Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar />
      <div className="orders-page">
        <div className="orders-container">
          <div className="orders-header">
            <button className="back-btn" onClick={() => navigate("/")}>
              <FiArrowLeft /> Back
            </button>
            <h1>Your Orders</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button 
                onClick={handleRefresh}
                disabled={refreshing}
                style={{
                  background: 'none',
                  border: '1px solid #ddd',
                  borderRadius: '50%',
                  width: '36px',
                  height: '36px',
                  cursor: refreshing ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: refreshing ? 0.5 : 1
                }}
                title="Refresh orders"
              >
                <FiRefreshCw size={16} className={refreshing ? 'spinning' : ''} />
              </button>
              <span className="order-count">{orders.length} order{orders.length > 1 ? 's' : ''}</span>
            </div>
          </div>

          <div className="orders-list">
            {orders.map((order, index) => (
              <div className="order-card" key={order.id || index}>
                <div className="order-card-header">
                  <div className="order-info">
                    <h3>Order #{order.id}</h3>
                    <p className="order-date">
                      <FiClock size={14} /> {formatDate(order.date)}
                    </p>
                  </div>
                  <div 
                    className="order-status"
                    style={{ backgroundColor: getStatusColor(order.status) }}
                  >
                    <FiCheckCircle size={14} />
                    {order.status || "Confirmed"}
                  </div>
                </div>

                <div className="order-items">
                  {order.items.map((item, idx) => (
                    <div className="order-item" key={idx}>
                      <div className="order-item-image">
                        <img
                          src={`${API_URL}/uploads/${item.image}`}
                          alt={item.productName}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "https://via.placeholder.com/60x60?text=Food";
                          }}
                        />
                      </div>
                      <div className="order-item-details">
                        <h4>{item.productName}</h4>
                        <p className="item-quantity">Qty: {item.quantity}</p>
                        {item.firmName && (
                          <p className="item-restaurant">{item.firmName}</p>
                        )}
                      </div>
                      <div className="order-item-price">
                        ₹{item.price * item.quantity}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="order-footer">
                  <div className="order-address">
                    <FiMapPin size={14} />
                    <span>
                      {order.address?.street}, {order.address?.city} - {order.address?.pincode}
                    </span>
                  </div>
                  <div className="order-total">
                    <span>Total Paid</span>
                    <strong>₹{order.total}</strong>
                  </div>
                </div>

                {order.paymentId && (
                  <div className="payment-info">
                    <FiPackage size={14} />
                    <span>Payment ID: {order.paymentId}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`
        .spinning {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
};

export default Orders;
