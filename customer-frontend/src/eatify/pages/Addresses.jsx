import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "../components/TopBar";
import { FiArrowLeft, FiPlus, FiEdit2, FiTrash2, FiMapPin, FiCheck, FiHome, FiBriefcase } from "react-icons/fi";

const Addresses = () => {
  const [user] = useState(() => localStorage.getItem("user"));

  const [addresses, setAddresses] = useState(() => {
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
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    street: "",
    city: "",
    pincode: "",
    type: "home", // home, work, other
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate("/login");
    }
  }, [navigate, user]);

  const resetForm = () => {
    setFormData({
      name: user?.split('@')[0] || "",
      phone: "",
      street: "",
      city: "",
      pincode: "",
      type: "home",
    });
    setEditingIndex(null);
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.name || !formData.phone || !formData.street || !formData.city || !formData.pincode) {
      alert("Please fill in all fields");
      return;
    }

    if (formData.phone.length !== 10) {
      alert("Please enter a valid 10-digit phone number");
      return;
    }

    if (formData.pincode.length !== 6) {
      alert("Please enter a valid 6-digit pincode");
      return;
    }

    let updatedAddresses;
    if (editingIndex !== null) {
      // Update existing address
      updatedAddresses = addresses.map((addr, idx) =>
        idx === editingIndex ? formData : addr
      );
    } else {
      // Add new address
      updatedAddresses = [...addresses, formData];
    }

    localStorage.setItem(`addresses_${user}`, JSON.stringify(updatedAddresses));
    setAddresses(updatedAddresses);
    resetForm();
  };

  const handleEdit = (index) => {
    setFormData(addresses[index]);
    setEditingIndex(index);
    setShowForm(true);
  };

  const handleDelete = (index) => {
    if (window.confirm("Are you sure you want to delete this address?")) {
      const updatedAddresses = addresses.filter((_, idx) => idx !== index);
      localStorage.setItem(`addresses_${user}`, JSON.stringify(updatedAddresses));
      setAddresses(updatedAddresses);
    }
  };

  const setAsDefault = (index) => {
    // Move selected address to first position
    const selectedAddress = addresses[index];
    const updatedAddresses = [
      selectedAddress,
      ...addresses.filter((_, idx) => idx !== index)
    ];
    localStorage.setItem(`addresses_${user}`, JSON.stringify(updatedAddresses));
    setAddresses(updatedAddresses);
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "home":
        return <FiHome size={16} />;
      case "work":
        return <FiBriefcase size={16} />;
      default:
        return <FiMapPin size={16} />;
    }
  };

  if (!user) return null;

  return (
    <>
      <TopBar />
      <div className="addresses-page">
        <div className="addresses-container">
          <div className="addresses-header">
            <button className="back-btn" onClick={() => navigate(-1)}>
              <FiArrowLeft /> Back
            </button>
            <h1>Manage Addresses</h1>
          </div>

          {/* Add New Address Button */}
          {!showForm && (
            <button
              className="add-address-card"
              onClick={() => {
                setFormData({
                  name: user?.split('@')[0] || "",
                  phone: "",
                  street: "",
                  city: "",
                  pincode: "",
                  type: "home",
                });
                setShowForm(true);
              }}
            >
              <FiPlus size={24} />
              <span>Add New Address</span>
            </button>
          )}

          {/* Address Form */}
          {showForm && (
            <div className="address-form-card">
              <h3>{editingIndex !== null ? "Edit Address" : "Add New Address"}</h3>
              <form onSubmit={handleSubmit}>
                {/* Address Type */}
                <div className="address-type-selector">
                  <label
                    className={`type-option ${formData.type === "home" ? "active" : ""}`}
                    onClick={() => setFormData({ ...formData, type: "home" })}
                  >
                    <FiHome />
                    <span>Home</span>
                  </label>
                  <label
                    className={`type-option ${formData.type === "work" ? "active" : ""}`}
                    onClick={() => setFormData({ ...formData, type: "work" })}
                  >
                    <FiBriefcase />
                    <span>Work</span>
                  </label>
                  <label
                    className={`type-option ${formData.type === "other" ? "active" : ""}`}
                    onClick={() => setFormData({ ...formData, type: "other" })}
                  >
                    <FiMapPin />
                    <span>Other</span>
                  </label>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Full Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Enter your name"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                      placeholder="10-digit mobile number"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Street Address</label>
                  <input
                    type="text"
                    value={formData.street}
                    onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                    placeholder="House no., Building, Street, Area"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>City</label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="City"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Pincode</label>
                    <input
                      type="text"
                      value={formData.pincode}
                      onChange={(e) => setFormData({ ...formData, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                      placeholder="6-digit pincode"
                      required
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button type="button" className="cancel-btn" onClick={resetForm}>
                    Cancel
                  </button>
                  <button type="submit" className="save-btn">
                    {editingIndex !== null ? "Update Address" : "Save Address"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Saved Addresses List */}
          {addresses.length > 0 && (
            <div className="saved-addresses-list">
              <h3>Saved Addresses</h3>
              {addresses.map((addr, index) => (
                <div className={`address-item ${index === 0 ? "default" : ""}`} key={index}>
                  <div className="address-item-header">
                    <div className="address-type">
                      {getTypeIcon(addr.type)}
                      <span>{addr.type || "Home"}</span>
                      {index === 0 && <span className="default-badge">Default</span>}
                    </div>
                    <div className="address-actions">
                      <button className="action-btn edit" onClick={() => handleEdit(index)}>
                        <FiEdit2 size={16} />
                      </button>
                      <button className="action-btn delete" onClick={() => handleDelete(index)}>
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="address-item-body">
                    <p className="address-name">{addr.name}</p>
                    <p className="address-text">{addr.street}</p>
                    <p className="address-text">{addr.city} - {addr.pincode}</p>
                    <p className="address-phone">Phone: {addr.phone}</p>
                  </div>
                  {index !== 0 && (
                    <button className="set-default-btn" onClick={() => setAsDefault(index)}>
                      <FiCheck size={14} /> Set as Default
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {addresses.length === 0 && !showForm && (
            <div className="no-addresses">
              <FiMapPin size={60} />
              <h3>No saved addresses</h3>
              <p>Add an address to make checkout faster</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Addresses;
