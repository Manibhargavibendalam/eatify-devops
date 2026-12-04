import React from "react";

const Sidebar = ({
  showFirmHandler,
  showProductHandler,
  showAllProductsHandler,
  showUserDetailsHandler,
  showFirmTitle
}) => {
  return (
    <div className="sideBarSection">
      <ul>
        {showFirmTitle ? <li onClick={showFirmHandler}>Add Firm</li>:""}
        
        <li onClick={showProductHandler}>Add Products</li>
        <li onClick={showAllProductsHandler}>All Products</li>
        <li onClick={showUserDetailsHandler}>User Details</li>
      </ul>
    </div>
  );
};

export default Sidebar;
