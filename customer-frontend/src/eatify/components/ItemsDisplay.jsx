import React, { useState } from "react";
import { itemData } from "../data";

const ItemsDisplay = ({ onItemClick }) => {
  const [displayItem, setDisplayItem] = useState(itemData);

  const handleItemClick = (itemName) => {
    if (onItemClick) {
      onItemClick(itemName);
    }
  };

  return (
    <div className="itemsection">
      {displayItem.map((item) => (
        <div 
          className="gallery" 
          key={item.id}
          onClick={() => handleItemClick(item.name)}
        >
          <img src={item.item_img} alt={item.name} />
          
        </div>
      ))}
    </div>
  );
};

export default ItemsDisplay;
