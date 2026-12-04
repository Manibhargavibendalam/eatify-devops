import React from 'react'
import { useState } from 'react'
import { API_URL } from '../../helpers(data)/apiPath'


const Login = ({showWelcomeHandler}) => {
    const [email,setEmail]=useState("");
    const [password,setPassword]=useState("");


    const loginHandler=async(e)=>{
      e.preventDefault();
     
      try{
        const response=await fetch(`${API_URL}/vendor/login`,{
          method:'POST',
          headers:{
            'Content-Type':'application/json',
          },
          body:JSON.stringify({email,password}),
        });
       

        const data=await response.json();
        console.log('Login.jsx Step 1: response data:', data);

        if (data && data.success) {
          console.log('Login.jsx Step 2: data.success is true');
          alert('Login Successful');
          localStorage.setItem('loginToken', data.token);
          setEmail('');
          setPassword('');
          
          // Fetch vendor data BEFORE calling showWelcomeHandler
          const vendorId=data.vendorId;
          console.log("checking for vendorid",vendorId);
          const vendorResponse=await fetch(`${API_URL}/vendor/single-vendor/${vendorId}`)
          const vendorData=await vendorResponse.json();
          console.log("Vendor data received:", vendorData);
          
          if(vendorResponse.ok && vendorData.vendor){
            const vendorFirmId=vendorData.vendorFirmId;
            
            // Check if vendor has a firm before accessing firmName
            if(vendorData.vendor.firm && vendorData.vendor.firm.length > 0){
              const vendorFirmName=vendorData.vendor.firm[0].firmName;
              console.log("Vendor Firm Name:",vendorFirmName);
              console.log("Vendor Firm ID:",vendorFirmId);
              localStorage.setItem("firmId",vendorFirmId);
              localStorage.setItem("firmName",vendorFirmName);
            } else {
              console.log("Vendor has no firm yet");
            }
          }
          
          // NOW call showWelcomeHandler after firmName is stored
          console.log('Login.jsx Step 3: typeof showWelcomeHandler =', typeof showWelcomeHandler);
          if (typeof showWelcomeHandler === 'function') {
            console.log('Login.jsx Step 4: calling showWelcomeHandler()');
            showWelcomeHandler();
            console.log('Login.jsx Step 5: showWelcomeHandler() called successfully');
          }
        } else {
          console.log('Login.jsx Step 2b: data.success is NOT true, data =', data);
          // Handle specific error messages
          if (data.error === "Invalid Email") {
            alert("Email not found. Please register first.");
            setEmail('');
            setPassword('');
          } else if (data.error === "Invalid Password") {
            alert("Incorrect password. Please try again.");
            setPassword('');
            
          } else {
            alert(data.error || data.message || "Login failed. Please try again.");
          }
        }

      }catch(error){
        console.error("Error during login:",error);
        alert("Login failed. Please try again.");

      }
    }


  return (
    <div className="loginSection">
      <form className="authForm" onSubmit={loginHandler}>
        <h3>Vendor Login</h3> <br/>
        <label>Email</label>
        <input type="text" name="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="Enter your email" /><br/>
        <label>Password</label>
        <input type="password" name="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Enter your password" /><br/>
        <div className="btnSubmit">
            <button type="submit">Submit</button>
        </div>
      </form>
    </div>
  )
}

export default Login;
