  import React from 'react'
  
  const Navbar = ({ showLoginHandler,showRegisterHandler,showLogOut,LogOutHandler,firmName}) => {

    return (
      <div className="navSection">
        <div className="company">
            Vendor Dashboard
        </div>
        <div className="firmName">
           {firmName && <h4>Firm: {firmName}</h4>}
        </div>
        <div className="userAuth">
          {
             !showLogOut ? <>
              <span onClick={showLoginHandler}>Login</span>
            <span onClick={showRegisterHandler}>Register</span>
          </>:<span onClick={LogOutHandler}>Logout</span> 
          }
          
           
            
        </div>
      </div>
    )
  }
  
  export default Navbar;
  