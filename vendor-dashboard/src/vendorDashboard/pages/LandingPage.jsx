import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Login from "../components/forms/Login";
import Register from "../components/forms/Register";
import AddFirm from "../components/forms/AddFirm";
import AddProduct from "../components/forms/AddProduct";
import Welcome from "../components/Welcome";
import AllProducts from "../components/AllProducts";
import UserDetails from "../components/UserDetails";

const LandingPage = () => {
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [showFirm, setShowFirm] = useState(false);
  const [showProduct, setShowProduct] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [showLogOut, setShowLogOut] = useState(false);
  const [showFirmTitle, setShowFirmTitle] = useState(true);
  const [firmName, setFirmName] = useState("");
  const [showUserDetails, setShowUserDetails] = useState(false);

  useEffect(() => {
    const loginToken = localStorage.getItem("loginToken");
    const storedFirmName = localStorage.getItem("firmName");

    if (loginToken) {
      setShowLogOut(true); // Show logout when logged in
    }
    if (storedFirmName) {
      setFirmName(storedFirmName);
      setShowFirmTitle(false); // Hide "Add Firm" if firm exists
    }
  }, []);

  const LogOutHandler = () => {
    if (!window.confirm("Are you sure to logout?")) return;
    localStorage.removeItem("loginToken");
    localStorage.removeItem("firmId");
    localStorage.removeItem("firmName");
    setShowLogOut(false);
    setShowWelcome(false);
    setShowFirmTitle(true);
    setFirmName(""); // Clear firm name
  };

  const showLoginHandler = () => {
    setShowLogin(true);
    setShowRegister(false);
    setShowFirm(false);
    setShowProduct(false);
    setShowWelcome(false);
    setShowAllProducts(false);
    setShowUserDetails(false);
  };

  const showRegisterHandler = () => {
    setShowRegister(true);
    setShowLogin(false);
    setShowFirm(false);
    setShowProduct(false);
    setShowWelcome(false);
    setShowAllProducts(false);
    setShowUserDetails(false);
  };

  const showFirmHandler = () => {
    if (showLogOut) {
      setShowFirm(true);
      setShowLogin(false);
      setShowRegister(false);
      setShowProduct(false);
      setShowWelcome(false);
      setShowAllProducts(false);
      setShowUserDetails(false);
    } else {
      alert("Please login first to add firm");
      setShowLogin(true);
      setShowRegister(false);
      setShowFirm(false);
      setShowProduct(false);
      setShowWelcome(false);
      setShowAllProducts(false);
      setShowUserDetails(false);
    }
  };

  const showProductHandler = () => {
    if (showLogOut) {
      setShowProduct(true);
      setShowLogin(false);
      setShowRegister(false);
      setShowFirm(false);
      setShowWelcome(false);
      setShowAllProducts(false);
      setShowUserDetails(false);
    }
    else{
      alert("Please login first to add product");
      setShowLogin(true);
      setShowRegister(false);
      setShowFirm(false);
      setShowProduct(false);
      setShowWelcome(false);
      setShowAllProducts(false);
      setShowUserDetails(false);
    }
  };

  const showWelcomeHandler = () => {
    // console.log('LandingPage: showWelcomeHandler called, setting showWelcome=true');
    setShowWelcome(true);
    setShowLogin(false);
    setShowRegister(false);
    setShowFirm(false);
    setShowProduct(false);
    setShowAllProducts(false);
    setShowUserDetails(false);
    setShowLogOut(true);

    // Update firmName from localStorage after login
    const storedFirmName = localStorage.getItem("firmName");
    if (storedFirmName) {
      setFirmName(storedFirmName);
      setShowFirmTitle(false);
    }
  };

  const showAllProductsHandler = () => {
    if (showLogOut) {
      setShowAllProducts(true);
      setShowLogin(false);
      setShowRegister(false);
      setShowFirm(false);
      setShowProduct(false);
      setShowWelcome(false);
      setShowUserDetails(false);
    }else{
      alert("Please login first to view products");
      setShowLogin(true);
      setShowRegister(false);
      setShowFirm(false);
      setShowProduct(false);
      setShowWelcome(false);
      setShowAllProducts(false);
      setShowUserDetails(false);
    }
  };

  const showUserDetailsHandler = () => {
    if (showLogOut) {
      setShowUserDetails(true);
      setShowLogin(false);
      setShowRegister(false);
      setShowFirm(false);
      setShowProduct(false);
      setShowWelcome(false);
      setShowAllProducts(false);
    } else {
      alert("Please login first to view orders");
      setShowLogin(true);
      setShowRegister(false);
      setShowFirm(false);
      setShowProduct(false);
      setShowWelcome(false);
      setShowAllProducts(false);
      setShowUserDetails(false);
    }
  };

  // Called when a firm is successfully added
  const onFirmAdded = (newFirmName, newFirmId) => {
    setFirmName(newFirmName);
    setShowFirmTitle(false); // Hide "Add Firm" option
    localStorage.setItem("firmName", newFirmName);
    localStorage.setItem("firmId", newFirmId);
    // Show welcome after adding firm
    setShowFirm(false);
    setShowWelcome(true);
  };

  // Debug: log state on every render
  // console.log('LandingPage render:', { showLogin, showRegister, showFirm, showProduct, showWelcome });

  return (
    <section className="LandingSection">
      <Navbar
        showLoginHandler={showLoginHandler}
        showRegisterHandler={showRegisterHandler}
        showLogOut={showLogOut}
        LogOutHandler={LogOutHandler}
        firmName={firmName}
      />
      <div className="collectionSection">
        <Sidebar
          showFirmHandler={showFirmHandler}
          showProductHandler={showProductHandler}
          showAllProductsHandler={showAllProductsHandler}
          showUserDetailsHandler={showUserDetailsHandler}
          showFirmTitle={showFirmTitle}
        />

        {showRegister && <Register showLoginHandler={showLoginHandler} />}
        {showLogin && <Login showWelcomeHandler={showWelcomeHandler} />}
        {showFirm && showLogOut && <AddFirm onFirmAdded={onFirmAdded} />}
        {showProduct && showLogOut && <AddProduct />}
        {showWelcome && <Welcome />}
        {showAllProducts && showLogOut && (
          <AllProducts showAllProductsHandler={showAllProductsHandler} />
        )}
        {showUserDetails && showLogOut && <UserDetails />}
      </div>
    </section>
  );
};

export default LandingPage;
