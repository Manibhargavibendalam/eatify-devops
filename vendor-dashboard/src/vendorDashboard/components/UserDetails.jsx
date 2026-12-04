import React, { useState, useEffect } from "react";
import { API_URL } from "../helpers(data)/apiPath";

const UserDetails = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    const firmId = localStorage.getItem("firmId");
    const token = localStorage.getItem("loginToken");

    if (!firmId) {
      setError("No firm found. Please add a firm first.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/order/${firmId}/orders`, {
        headers: {
          token: token,
        },
      });

      const data = await response.json();

      if (data.success) {
        setOrders(data.orders);
      } else {
        setError(data.error || "Failed to fetch orders");
      }
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (orderId, newStatus) => {
    const token = localStorage.getItem("loginToken");

    try {
      const response = await fetch(`${API_URL}/order/${orderId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          token: token,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (data.success) {
        // Update local state
        setOrders((prevOrders) =>
          prevOrders.map((order) =>
            order._id === orderId ? { ...order, status: newStatus } : order
          )
        );
        alert("Order status updated!");
      } else {
        alert(data.error || "Failed to update status");
      }
    } catch (err) {
      console.error("Error updating status:", err);
      alert("Failed to update status");
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: "#f59e0b",
      confirmed: "#3b82f6",
      preparing: "#8b5cf6",
      "out-for-delivery": "#06b6d4",
      delivered: "#10b981",
      cancelled: "#ef4444",
    };
    return colors[status] || "#6b7280";
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="userDetailsSection">
        <h2>Customer Orders</h2>
        <p style={{ textAlign: "center", color: "#718096" }}>Loading orders...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="userDetailsSection">
        <h2>Customer Orders</h2>
        <p style={{ textAlign: "center", color: "#ef4444" }}>{error}</p>
      </div>
    );
  }

  return (
    <div className="userDetailsSection">
      <h2>Customer Orders</h2>
      
      {orders.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px 20px" }}>
          <p style={{ fontSize: "1.2rem", color: "#718096", marginBottom: "10px" }}>
            📦 No orders yet
          </p>
          <p style={{ color: "#a0aec0", fontSize: "0.95rem" }}>
            When customers place orders from the app, they will appear here.
          </p>
        </div>
      ) : (
        <div className="ordersContainer">
          {orders.map((order) => (
            <div className="orderCard" key={order._id}>
              <div className="orderHeader">
                <span className="orderId">Order #{order._id.slice(-6).toUpperCase()}</span>
                <span
                  className="orderStatus"
                  style={{ backgroundColor: getStatusColor(order.status) }}
                >
                  {order.status.replace("-", " ").toUpperCase()}
                </span>
              </div>

              <div className="customerInfo">
                <p><strong>Customer:</strong> {order.customerName}</p>
                <p><strong>Phone:</strong> {order.customerPhone}</p>
                <p><strong>Address:</strong> {order.customerAddress}</p>
                <p><strong>Date:</strong> {formatDate(order.createdAt)}</p>
              </div>

              <div className="orderItems">
                <strong>Items:</strong>
                <ul>
                  {order.items.map((item, index) => (
                    <li key={index}>
                      {item.productName} x {item.quantity} - ₹{item.price * item.quantity}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="orderFooter">
                <span className="totalAmount">
                  <strong>Total:</strong> ₹{order.totalAmount}
                </span>
                <span className="paymentMethod">
                  <strong>Payment:</strong> {order.paymentMethod.toUpperCase()}
                </span>
              </div>

              <div className="statusUpdate">
                <label>Update Status:</label>
                <select
                  value={order.status}
                  onChange={(e) => updateStatus(order._id, e.target.value)}
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="preparing">Preparing</option>
                  <option value="out-for-delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserDetails;
