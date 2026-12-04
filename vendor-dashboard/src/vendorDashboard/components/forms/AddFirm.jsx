import React, { useState, useRef } from "react";
import { API_URL } from "../../helpers(data)/apiPath";

const AddFirm = ({ onFirmAdded }) => {
  const [firmName, setFirmName] = useState("");
  const [area, setArea] = useState("");
  const [category, setCategory] = useState([]);
  const [region, setRegion] = useState([]);
  const [offer, setOffer] = useState("");
  const [file, setFile] = useState(null);
  const fileInputRef = useRef(null);

  const handleCategoryChange = (event) => {
    const value = event.target.value;
    if (category.includes(value)) {
      setCategory(category.filter((item) => item !== value));
    } else {
      setCategory([...category, value]);
    }
  };

  const handleRegionChange = (event) => {
    const value = event.target.value;
    if (region.includes(value)) {
      setRegion(region.filter((item) => item !== value));
    } else {
      setRegion([...region, value]);
    }
  };

  const handleImageUpload = (event) => {
    const selectedImage = event.target.files[0];
    setFile(selectedImage);
  };

  const handleFirmSubmit = async (e) => {
    e.preventDefault();
    try {
      const loginToken = localStorage.getItem("loginToken");
      if (!loginToken) {
        console.error("User not authenticated");
      }
      const formData = new FormData();
      formData.append("firmName", firmName);
      formData.append("area", area);
      formData.append("offer", offer);

      category.forEach((value) => {
        formData.append("category", value);
      });

      region.forEach((value) => {
        formData.append("region", value);
      });
      if (file) {
        formData.append("image", file);
      }

      const response = await fetch(`${API_URL}/firm/addFirm`, {
        method: "POST",
        headers: {
          token: `${loginToken}`,
        },
        body: formData,
      });

      console.log("AddFirm response status:", response.status);

      // if (!response.ok) {
      //   const errorText = await response.text();
      //   console.error("AddFirm error response:", response.status, errorText);
      //   alert("Failed to add firm. Server returned " + response.status);
      //   return;
      // }

      const data = await response.json();
      console.log("AddFirm response data:", data);

      if (data.success) {
        console.log(data);
        const addedFirmName = firmName; // Store before clearing
        setFirmName("");
        setArea("");
        setCategory([]);
        setRegion([]);
        setOffer("");
        setFile(null);
        // Clear the file input element
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        alert("Firm added successfully");
        
        console.log("this is firm ID", data.firmId);
        const firmId = data.firmId;
        localStorage.setItem("firmId", firmId);
        localStorage.setItem("firmName", addedFirmName);
        
        // Call parent callback to update navbar and hide Add Firm
        if (onFirmAdded) {
          onFirmAdded(addedFirmName, firmId);
        }
      } else if (data.message === "Vendor can have only one firm") {
        alert("Firm Exists. Only 1 firm can be added per vendor."); 
      } else if (data.error && data.error.includes("already exists")) {
        alert(data.error); // Show "A firm with this name already exists..."
      } else {
        alert(data.error || data.message || "Failed to add firm");
      }
      // else{
      //   console.error("Failed to add firm:", data.message || data.error);
      //   alert("Failed to add firm: " + (data.message || data.error || 'Unknown error'));
      // }
    } catch (error) {
      console.error("Failed to add firm:", error);
    }
  };

  return (
    <div className="firmSection">
      <form className="tableForm" onSubmit={handleFirmSubmit}>
        <h2>Add New Firm</h2>
        <label>Firm Name</label>
        <input
          type="text"
          name="firmName"
          value={firmName}
          onChange={(e) => setFirmName(e.target.value)}
        />

        <label>Area</label>
        <input
          type="text"
          name="area"
          value={area}
          onChange={(e) => setArea(e.target.value)}
        />

        <div className="checkInp">
          <label>Category</label>
          <div className="inputsContainer">
            <div className="checboxContainer">
              <label>Veg</label>
              <input
                type="checkbox"
                value="veg"
                checked={category.includes("veg")}
                onChange={handleCategoryChange}
              />
            </div>
            <div className="checboxContainer">
              <label>Non-Veg</label>
              <input
                type="checkbox"
                value="non-veg"
                checked={category.includes("non-veg")}
                onChange={handleCategoryChange}
              />
            </div>
          </div>
        </div>

        <label>Offer</label>
        <input
          type="text"
          name="offer"
          value={offer}
          onChange={(e) => setOffer(e.target.value)}
        />

        <div className="checkInp">
          <label>Region</label>
          <div className="inputsContainer">
            <div className="regBoxContainer">
              <label>South Indian</label>
              <input
                type="checkbox"
                value="south-indian"
                checked={region.includes("south-indian")}
                onChange={handleRegionChange}
              />
            </div>
            <div className="regBoxContainer">
              <label>North-Indian</label>
              <input
                type="checkbox"
                value="north-indian"
                checked={region.includes("north-indian")}
                onChange={handleRegionChange}
              />
            </div>
            <div className="regBoxContainer">
              <label>Chinese</label>
              <input
                type="checkbox"
                value="chinese"
                checked={region.includes("chinese")}
                onChange={handleRegionChange}
              />
            </div>
            <div className="regBoxContainer">
              <label>Italian</label>
              <input
                type="checkbox"
                value="italian"
                checked={region.includes("italian")}
                onChange={handleRegionChange}
              />
            </div>
            <div className="regBoxContainer">
              <label>Thai</label>
              <input
                type="checkbox"
                value="thai"
                checked={region.includes("thai")}
                onChange={handleRegionChange}
              />
            </div>
            <div className="regBoxContainer">
              <label>Bakery</label>
              <input
                type="checkbox"
                value="bakery"
                checked={region.includes("bakery")}
                onChange={handleRegionChange}
              />
            </div>
          </div>
        </div>

        <label>Firm Image</label>
        <input
          type="file"
          name="image"
          ref={fileInputRef}
          onChange={handleImageUpload}
        />
        <br />
        <div className="btnSubmit">
          <button>Submit</button>
        </div>
      </form>
    </div>
  );
};

export default AddFirm;
