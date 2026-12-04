import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiShoppingCart, FiSearch, FiPackage } from 'react-icons/fi';

const TopBar = ({ searchQuery, setSearchQuery }) => {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(storedUser);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("cart");
    setUser(null);
    navigate("/");
  };

  const handleSearchChange = (e) => {
    if (setSearchQuery) {
      setSearchQuery(e.target.value);
    }
  };

  const cartItems = JSON.parse(localStorage.getItem("cart") || "[]");
  const cartCount = cartItems.reduce((total, item) => total + (item.quantity || 1), 0);

  return (
    <header className="topbarsection">
      <Link to="/" className="companytitle">
        <h2>Eatify</h2>
      </Link>

      <div className="searchbar">
        <FiSearch className="search-icon" />
        <input 
          type="text" 
          placeholder="Search for restaurants, cuisines, dishes..." 
          value={searchQuery || ''}
          onChange={handleSearchChange}
        />
        {searchQuery && (
          <button className="clear-search" onClick={() => setSearchQuery && setSearchQuery('')}>
            ×
          </button>
        )}
      </div>

      <nav className="navbar-right">
        {user ? (
          <>
            <Link to="/orders" className="orders-link">
              <FiPackage size={18} />
              <span>Orders</span>
            </Link>
            <Link to="/cart" className="cart-link">
              <FiShoppingCart size={20} />
              <span>Cart</span>
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </Link>
            <div className="user-info">
              <span className="user-name">{user.split('@')[0]}</span>
              <button className="logout-btn" onClick={handleLogout}>Logout</button>
            </div>
          </>
        ) : (
          <div className="auth-links">
            <Link to="/login" className="login-link">Login</Link>
            <Link to="/signup" className="signup-link">Sign Up</Link>
          </div>
        )}
      </nav>
    </header>
  );
};

export default TopBar;
