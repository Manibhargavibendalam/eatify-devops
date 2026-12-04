import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../api";
import { FiStar, FiClock, FiSearch, FiMapPin, FiArrowLeft } from "react-icons/fi";

const SearchResults = ({ searchQuery, onClearSearch }) => {
  const [restaurants, setRestaurants] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch all vendors/restaurants
        const vendorResponse = await fetch(`${API_URL}/vendor/all-vendors`);
        const vendorData = await vendorResponse.json();

        // Extract all restaurants from vendors
        const allRestaurants = [];
        if (vendorData.vendors) {
          vendorData.vendors.forEach((vendor) => {
            if (vendor.firm && vendor.firm.length > 0) {
              vendor.firm.forEach((firm) => {
                allRestaurants.push({
                  ...firm,
                  vendorId: vendor._id,
                });
              });
            }
          });
        }

        const query = searchQuery.toLowerCase().trim();

        // Filter restaurants by name, area, or cuisine
        const filteredRestaurants = allRestaurants.filter(
          (restaurant) =>
            restaurant.firmName?.toLowerCase().includes(query) ||
            restaurant.area?.toLowerCase().includes(query) ||
            restaurant.region?.some((r) => r.toLowerCase().includes(query))
        );

        // Fetch products from each restaurant and filter
        const allProducts = [];
        for (const restaurant of allRestaurants) {
          try {
            const productResponse = await fetch(`${API_URL}/product/${restaurant._id}/products`);
            const productData = await productResponse.json();
            if (productData.products && productData.products.length > 0) {
              productData.products.forEach((product) => {
                allProducts.push({
                  ...product,
                  firmName: restaurant.firmName,
                  firmId: restaurant._id,
                  firmArea: restaurant.area,
                });
              });
            }
          } catch (err) {
            console.log(`No products for ${restaurant.firmName}`);
          }
        }

        // Filter products by name, description, or category
        const filteredProducts = allProducts.filter(
          (product) =>
            product.productName?.toLowerCase().includes(query) ||
            product.description?.toLowerCase().includes(query) ||
            product.category?.some?.((c) => c.toLowerCase().includes(query)) ||
            (typeof product.category === 'string' && product.category.toLowerCase().includes(query))
        );

        setRestaurants(filteredRestaurants);
        setProducts(filteredProducts);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching search data:", error);
        setLoading(false);
      }
    };

    if (searchQuery.trim()) {
      fetchData();
    }
  }, [searchQuery]);

  const totalResults = restaurants.length + products.length;

  if (loading) {
    return (
      <div className="search-results">
        <div className="search-loading">
          <FiSearch size={40} />
          <p>Searching for "{searchQuery}"...</p>
        </div>
      </div>
    );
  }

  if (totalResults === 0) {
    return (
      <div className="search-results">
        <div className="search-empty">
          <FiSearch size={60} />
          <h2>No items found for "{searchQuery}"</h2>
          <p>Try searching with different keywords</p>
          {onClearSearch && (
            <button className="back-to-home-btn" onClick={onClearSearch}>
              <FiArrowLeft /> Back to Home
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="search-results">
      <div className="search-header">
        <div className="search-header-left">
          {onClearSearch && (
            <button className="back-btn-small" onClick={onClearSearch}>
              <FiArrowLeft />
            </button>
          )}
          <h2>
            <FiSearch /> Search Results for "{searchQuery}"
          </h2>
        </div>
        <p>{totalResults} results found</p>
      </div>

      {/* Tabs */}
      <div className="search-tabs">
        <button
          className={activeTab === "all" ? "active" : ""}
          onClick={() => setActiveTab("all")}
        >
          All ({totalResults})
        </button>
        <button
          className={activeTab === "restaurants" ? "active" : ""}
          onClick={() => setActiveTab("restaurants")}
        >
          Restaurants ({restaurants.length})
        </button>
        <button
          className={activeTab === "dishes" ? "active" : ""}
          onClick={() => setActiveTab("dishes")}
        >
          Dishes ({products.length})
        </button>
      </div>

      {/* Restaurant Results */}
      {(activeTab === "all" || activeTab === "restaurants") && restaurants.length > 0 && (
        <div className="results-section">
          <h3 className="section-title">🍽️ Restaurants</h3>
          <div className="restaurants-grid">
            {restaurants.map((restaurant) => (
              <Link
                to={`/products/${restaurant._id}/${restaurant.firmName}`}
                className="link"
                key={restaurant._id}
              >
                <div className="firmGroupBox">
                  <div className="firmImage">
                    <img
                      src={`${API_URL}/uploads/${restaurant.image}`}
                      alt={restaurant.firmName}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "https://via.placeholder.com/300x180?text=Restaurant";
                      }}
                    />
                    {restaurant.offer && (
                      <div className="firmOffer">{restaurant.offer} OFF</div>
                    )}
                  </div>
                  <div className="firmDetails">
                    <h4 className="firmName">{restaurant.firmName}</h4>
                    <div className="firmRating">
                      <span className="rating-badge">
                        <FiStar /> 4.2
                      </span>
                      <span className="delivery-time">
                        <FiClock /> 25-30 min
                      </span>
                    </div>
                    <p className="firmCuisine">{restaurant.region?.join(", ")}</p>
                    <p className="firmArea">
                      <FiMapPin size={12} /> {restaurant.area}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Product/Dish Results */}
      {(activeTab === "all" || activeTab === "dishes") && products.length > 0 && (
        <div className="results-section">
          <h3 className="section-title">🍕 Dishes</h3>
          <div className="dishes-grid">
            {products.map((product) => (
              <Link
                to={`/products/${product.firmId}/${product.firmName}`}
                className="link"
                key={product._id}
              >
                <div className="dish-card">
                  <div className="dish-image">
                    <img
                      src={`${API_URL}/uploads/${product.image}`}
                      alt={product.productName}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "https://via.placeholder.com/150x120?text=Food";
                      }}
                    />
                    <span className={`veg-badge ${product.category?.includes('veg') ? 'veg' : 'non-veg'}`}>
                      ●
                    </span>
                  </div>
                  <div className="dish-info">
                    <h4>{product.productName}</h4>
                    <p className="dish-price">₹{product.price}</p>
                    <p className="dish-restaurant">
                      <FiMapPin size={12} /> {product.firmName}
                    </p>
                    {product.description && (
                      <p className="dish-description">{product.description}</p>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchResults;
