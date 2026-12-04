import React from 'react'
import { useState } from 'react'
import { API_URL } from '../../helpers(data)/apiPath'

const Register = ({showLoginHandler}) => {
  const [username,setUsername]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);

  const handleSubmit=async(e)=>{
    e.preventDefault();
    try {
      const response=await fetch(`${API_URL}/vendor/register`,{
        method:'POST',
        headers:{
          'Content-Type':'application/json'
        },
        body:JSON.stringify({username,email,password})
      })

      const data=await response.json();
      console.log("Server response:", data);
      
      if(response.ok && data.success){
        console.log(data);
        setUsername("");
        setEmail("");
        setPassword("");
        alert("Vendor Registration Successful");
        showLoginHandler();
      } else {
        // Show the actual error message from the server
        alert(data.message || data.error || "Registration failed. Please check your input.");
      }
      
    } catch (error) {
        console.error("Error during registration:",error);
        alert("Registration failed. Please try again.");
    }

  } 
   
  return (
    <div className="registerSection">
        <form className="authForm" onSubmit={handleSubmit}>
        <h3>Vendor Registration</h3>
        <label>Username</label>
        <input type="text" name="username" value={username} onChange={(e)=> setUsername(e.target.value)} placeholder="Enter your username" /><br/>
        <label>Email</label>
        <input type="text" name="email" value={email} onChange={(e)=> setEmail(e.target.value)} placeholder="Enter your email" /><br/>
        <label>Password</label>
        <input type="password" name="password" value={password} onChange={(e)=> setPassword(e.target.value)} placeholder="Enter your password" /><br/>    
        <div className="btnSubmit">
            <button>Register</button>
        </div>
        </form>
      
    </div>
  )
}

export default Register;
