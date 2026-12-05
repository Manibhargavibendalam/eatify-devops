import React, { useEffect, useState } from "react";
import { API_URL } from "../api";
import { Link } from "react-router-dom";
import { FiStar, FiClock } from "react-icons/fi";

const FirmCollection = () => {
  const [firmData, setFirmData] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState("All");
  const [activeCategory, setActiveCategory] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFirms() {
      try {
        const response = await fetch(
          `${API_URL}/vendor/all-vendors`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch restaurants");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setFirmData(data.vendors || []);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Restaurant data not fetched", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadFirms();

    return () => controller.abort();
  }, []);

  const filterHandler = (region, category) => {
    setSelectedRegion(region);
    setActiveCategory(category);
  };

  const categories = [
    { label: "All", value: "all", region: "All" },
    { label: "South Indian", value: "south-indian", region: "South-Indian" },
    { label: "North Indian", value: "north-indian", region: "North-Indian" },
    { label: "Chinese", value: "chinese", region: "Chinese" },
    { label: "Bakery", value: "bakery", region: "Bakery" },
    { label: "Italian", value: "italian", region: "Italian" },
    {label:"Thai", value:"thai", region:"Thai"},
  ];

  return (
    <section className="firm-collection">
      <h3>Restaurants with online food delivery in Hyderabad</h3>
      
      <div className="filterButtons">
        {categories.map((cat) => (
          <button
            key={cat.value}
            onClick={() => filterHandler(cat.region, cat.value)}
            className={activeCategory === cat.value ? "activeButton" : ""}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-restaurants">Loading restaurants...</div>
      ) : (
        <div className="firmSection">
          {firmData.map((data) =>
            data.firm.map((item) => {
              if (
                selectedRegion === "All" ||
                item.region.includes(selectedRegion.toLowerCase())
              ) {
                return (
                  <Link
                    to={`/products/${item._id}/${item.firmName}`}
                    className="link"
                    key={item._id}
                  >
                    <div className="firmGroupBox">
                      <div className="firmImage">
                        <img
                          src={`${API_URL}/uploads/${item.image}`}
                          alt={item.firmName}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "https://via.placeholder.com/300x180?text=Restaurant";
                          }}
                        />
                        {item.offer && <div className="firmOffer">{item.offer} OFF</div>}
                      </div>
                      <div className="firmDetails">
                        <h4 className="firmName">{item.firmName}</h4>
                        <div className="firmRating">
                          <span className="rating-badge">
                            <FiStar /> 4.2
                          </span>
                          <span className="delivery-time">
                            <FiClock /> 25-30 min
                          </span>
                        </div>
                        <p className="firmCuisine">{item.region.join(", ")}</p>
                        <p className="firmArea">{item.area}</p>
                      </div>
                    </div>
                  </Link>
                );
              }
              return null;
            })
          )}
        </div>
      )}
    </section>
  );
};

export default FirmCollection;
