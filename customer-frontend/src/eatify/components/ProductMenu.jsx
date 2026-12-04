import React, { useEffect, useState } from "react";
import { API_URL } from "../api";
import { useParams, useNavigate } from "react-router-dom";
import TopBar from "./TopBar";
import { FiStar, FiClock, FiArrowLeft, FiPlus, FiMinus } from "react-icons/fi";

const ProductMenu = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const { firmId, firmName } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const savedCart = JSON.parse(localStorage.getItem("cart") || "[]");
    setCart(savedCart);
  }, []);

  const productHandler = async () => {
    try {
      const response = await fetch(`${API_URL}/product/${firmId}/products`);
      const newProductData = await response.json();
      setProducts(newProductData.products || []);
      setLoading(false);
    } catch (error) {
      console.error("Products failed to fetch", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    productHandler();
  }, [firmId]);

  const addToCart = (product) => {
    const existingItem = cart.find((item) => item._id === product._id);
    let newCart;

    if (existingItem) {
      newCart = cart.map((item) =>
        item._id === product._id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    } else {
      newCart = [...cart, { ...product, quantity: 1, firmName, firmId }];
    }

    setCart(newCart);
    localStorage.setItem("cart", JSON.stringify(newCart));
  };

  const removeFromCart = (productId) => {
    const existingItem = cart.find((item) => item._id === productId);
    let newCart;

    if (existingItem && existingItem.quantity > 1) {
      newCart = cart.map((item) =>
        item._id === productId
          ? { ...item, quantity: item.quantity - 1 }
          : item
      );
    } else {
      newCart = cart.filter((item) => item._id !== productId);
    }

    setCart(newCart);
    localStorage.setItem("cart", JSON.stringify(newCart));
  };

  const getItemQuantity = (productId) => {
    const item = cart.find((item) => item._id === productId);
    return item ? item.quantity : 0;
  };

  return (
    <>
      <TopBar />
      <div className="product-page">
        <div className="product-header">
          <button className="back-btn" onClick={() => navigate(-1)}>
            <FiArrowLeft /> Back
          </button>
          <div className="restaurant-info">
            <h1>{firmName}</h1>
            <div className="restaurant-meta">
              <span className="rating">
                <FiStar /> 4.2 (1K+ ratings)
              </span>
              <span className="delivery-time">
                <FiClock /> 25-30 min
              </span>
            </div>
          </div>
        </div>

        <div className="menu-section">
          <h2>Menu</h2>
          
          {loading ? (
            <div className="loading">Loading menu...</div>
          ) : products.length === 0 ? (
            <div className="no-products">No products available</div>
          ) : (
            <div className="product-list">
              {products.map((item) => (
                <div className="productBox" key={item._id}>
                  <div className="product-info">
                    <span className={`veg-badge ${item.category?.includes('veg') ? 'veg' : 'non-veg'}`}>
                      ●
                    </span>
                    <h3>{item.productName}</h3>
                    <p className="price">₹{item.price}</p>
                    <p className="description">{item.description}</p>
                  </div>
                  <div className="product-image-container">
                    <img
                      src={`${API_URL}/uploads/${item.image}`}
                      alt={item.productName}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "https://via.placeholder.com/150x120?text=Food";
                      }}
                    />
                    {getItemQuantity(item._id) > 0 ? (
                      <div className="quantity-control">
                        <button onClick={() => removeFromCart(item._id)}>
                          <FiMinus />
                        </button>
                        <span>{getItemQuantity(item._id)}</span>
                        <button onClick={() => addToCart(item)}>
                          <FiPlus />
                        </button>
                      </div>
                    ) : (
                      <button className="add-btn" onClick={() => addToCart(item)}>
                        ADD
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ProductMenu;
