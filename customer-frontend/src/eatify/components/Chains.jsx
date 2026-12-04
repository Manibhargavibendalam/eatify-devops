import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../api";
import { FaRegArrowAltCircleLeft } from "react-icons/fa";
import { FaRegArrowAltCircleRight } from "react-icons/fa";
import { ColorRing } from "react-loader-spinner";

const Chains = () => {
  const [vendorData, setVendorData] = useState([]);
  const [scrollPosition, setScrollPosition] = useState(0);
  const [loading, setLoading] = useState(true);

  const vendorFirmHandler = async () => {
    try {
      const response = await fetch(`${API_URL}/vendor/all-vendors`);

      const newData = await response.json();
      setVendorData(newData);
      console.log("this is api data", newData);
      setLoading(false);
    } catch (error) {
      alert("Failed to fetch data");
      console.error("Failed to fetch data");
      setLoading(true);
    }
  };

  useEffect(() => {
    vendorFirmHandler();
  }, []);

  const handleScroll = (direction) => {
    const gallery = document.getElementById("chainGallery");
    const scrollAmount = 400;

    if (direction === "left") {
      gallery.scrollTo({
        left: gallery.scrollLeft - scrollAmount,
        behavior: "smooth",
      });
    } else if (direction === "right") {
      gallery.scrollTo({
        left: gallery.scrollLeft + scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="mediachainsection">
      <div className="loadersection">
        {loading && (
          <>
            <div className="loader">Your 🍲 is loading...wait a second</div>
            <ColorRing
              visible={true}
              height="80"
              width="80"
              ariaLabel="color-ring-loading"
              wrapperStyle={{}}
              wrapperClass="color-ring-wrapper"
              colors={["#e15b64", "#f47e60", "#f8b26a", "#abbd81", "#849b87"]}
            />
          </>
        )}
      </div>

      <div className="chain-header">
        <h3>Top restaurant chains in Hyderabad</h3>
        <div className="btnsection">
          <button onClick={() => handleScroll("left")}>
            <FaRegArrowAltCircleLeft className="btnIcons" />
          </button>
          <button onClick={() => handleScroll("right")}>
            <FaRegArrowAltCircleRight className="btnIcons" />
          </button>
        </div>
      </div>
      <section
        className="chainSection"
        id="chainGallery"
        onScroll={(e) => setScrollPosition(e.target.scrollLeft)}
      >
        {vendorData.vendors &&
          vendorData.vendors.map((vendor) => {
            return (
              <React.Fragment key={vendor._id}>
                <div className="vendorbox">
                  {vendor.firm.map((item) => {
                    return (
                      <Link 
                        to={`/products/${item._id}/${item.firmName}`} 
                        key={item._id}
                        className="chain-link"
                      >
                        <div className="firmimage1">
                          <img
                            src={`${API_URL}/uploads/${item.image}`}
                            alt={item.firmName}
                          />
                        </div>
                        
                      </Link>
                    );
                  })}
                </div>
              </React.Fragment>
            );
          })}
      </section>
    </div>
  );
};

export default Chains;
