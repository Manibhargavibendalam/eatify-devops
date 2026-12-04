import React, { useState, useEffect } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

const PromoBanner = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const banners = [
    {
      id: 1,
      title: "50% OFF",
      subtitle: "Up to ₹100 on your first order",
      code: "WELCOME50",
      bgImage: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=80",
      overlay: "linear-gradient(135deg, rgba(255,82,0,0.92) 0%, rgba(255,126,61,0.85) 100%)",
    },
    {
      id: 2,
      title: "FREE DELIVERY",
      subtitle: "No delivery fee on orders above ₹199",
      code: "FREEDEL",
      bgImage: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200&q=80",
      overlay: "linear-gradient(135deg, rgba(96,178,70,0.92) 0%, rgba(126,217,87,0.85) 100%)",
    },
    {
      id: 3,
      title: "FLAT ₹150 OFF",
      subtitle: "On orders above ₹499",
      code: "SAVE150",
      bgImage: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200&q=80",
      overlay: "linear-gradient(135deg, rgba(93,95,239,0.92) 0%, rgba(124,126,255,0.85) 100%)",
    },
    {
      id: 4,
      title: "60% OFF",
      subtitle: "On all Biryani & North Indian",
      code: "BIRYANI60",
      bgImage: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=1200&q=80",
      overlay: "linear-gradient(135deg, rgba(233,30,99,0.92) 0%, rgba(240,98,146,0.85) 100%)",
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % banners.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + banners.length) % banners.length);
  };

  return (
    <div className="promo-banner-section">
      <div className="promo-banner-header">
        <h3>🔥 Best Offers For You</h3>
        <div className="promo-banner-arrows">
          <button className="promo-arrow-btn" onClick={prevSlide}>
            <FiChevronLeft />
          </button>
          <button className="promo-arrow-btn" onClick={nextSlide}>
            <FiChevronRight />
          </button>
        </div>
      </div>

      <div className="promo-banner-slider">
        {banners.map((banner, index) => (
          <div
            key={banner.id}
            className={`promo-banner-slide ${index === currentSlide ? "active" : ""}`}
            style={{
              backgroundImage: `${banner.overlay}, url(${banner.bgImage})`,
            }}
          >
            <div className="promo-banner-content">
              <span className="promo-badge">LIMITED TIME</span>
              <h2>{banner.title}</h2>
              <p>{banner.subtitle}</p>
              <div className="promo-coupon">
                <span>Use code</span>
                <strong>{banner.code}</strong>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="promo-banner-dots">
        {banners.map((_, index) => (
          <span
            key={index}
            className={`promo-dot ${index === currentSlide ? "active" : ""}`}
            onClick={() => setCurrentSlide(index)}
          />
        ))}
      </div>
    </div>
  );
};

export default PromoBanner;
