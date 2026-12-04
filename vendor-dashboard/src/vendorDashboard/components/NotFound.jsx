import React from "react";
import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <>
      

      <div className="errorSection">
        <img
          src="/notfound.jpeg"
          alt="404 Not Found"
          width="400px"
          height="400px"
        />
        <Link to="/">
        <button   className="backButton">Go Back to Home</button>
      </Link>
      </div>
      
    </>
  );
};

export default NotFound;
