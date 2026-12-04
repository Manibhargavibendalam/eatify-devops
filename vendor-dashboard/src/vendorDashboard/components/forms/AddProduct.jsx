import React, { useState, useRef } from 'react'
import { API_URL } from '../../helpers(data)/apiPath'

const AddProduct = () => {
  const [productName,setProductName]=useState("");
  const [price,setPrice]=useState("");
  const [category,setCategory]=useState([]);  // Fix: initialize as array
  const [bestSeller,setBestSeller]=useState(false);
  const [image,setImage]=useState(null);
  const [description,setDescription]=useState("");
  const fileInputRef = useRef(null);

   const handleCategoryChange=(event)=>{
    const value=event.target.value;
    if(category.includes(value)){
      setCategory(category.filter((item)=> item!==value));
    }else{
      setCategory([...category, value]);
    }
  }


  const handleBestSeller =(event)=>{
    const value=event.target.value === 'true'
    setBestSeller(value);

  }

  const handleImageUpload=(event)=>{
    const selectedImage=event.target.files[0];
    setImage(selectedImage);
  }


   const handleAddProduct = async(e)=>{
    e.preventDefault();

    try{
      const loginToken=localStorage.getItem('loginToken');
      const firmId=localStorage.getItem('firmId');
      
      console.log('AddProduct: loginToken exists:', !!loginToken);
      console.log('AddProduct: firmId:', firmId);
      
      if(!loginToken || !firmId){
        console.error("User not authenticated or firmId missing");
        alert("Please login and select a firm first");
        return;
      }

      const formData=new FormData();
      formData.append('productName',productName);
      formData.append('price',price);
      formData.append('description',description);
      formData.append('bestSeller',bestSeller);  // Add bestSeller
      
      if(image){
        formData.append('image',image);
      }

      category.forEach((value)=>{
        formData.append('category',value);
      });

      console.log('AddProduct: sending request to', `${API_URL}/product/add-product/${firmId}`);

     const response=await fetch(`${API_URL}/product/add-product/${firmId}`,{
      method:'POST',
      headers:{
        'token': loginToken  // Add authentication token
      },
      body:formData,
     });
     
     console.log('AddProduct: response status:', response.status);
     
     if (!response.ok) {
       const errorText = await response.text();
       console.error('AddProduct error:', response.status, errorText);
       alert('Failed to add product. Server returned ' + response.status);
       return;
     }
     
     const data=await response.json();
     console.log('AddProduct: response data:', data);

     // Handle both response formats: {success: true} or {productName: ...}
     if(data.success || data.productName){
      alert("Product added successfully");
      // Clear form
      setProductName("");
      setPrice("");
      setCategory([]);
      setBestSeller(false);
      setDescription("");
      setImage(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
     } else {
      alert("Failed to add product: " + (data.message || data.error || 'Unknown error'));
     }


    }catch(error){
      console.error("AddProduct error:", error);
      alert("Failed to add product: " + error.message); 
    }
  }

  return (
     <div className="firmSection">
      <form className="tableForm" onSubmit={handleAddProduct}>
        <h2>Add New Product</h2>
        <label>Product Name</label>
        <input type="text"  value={productName} onChange={(e)=>setProductName(e.target.value)} />
        <label>Price</label>
        <input type="text" value={price} onChange={(e)=>setPrice(e.target.value)} />

        <div className="checkInp">
          <label>Category</label>
          <div className="inputsContainer">
            <div className="checboxContainer">
              <label>Veg</label>
              <input type="checkbox" value='veg' checked={category.includes('veg')} onChange={handleCategoryChange} />
            </div>
            <div className="checboxContainer">
              <label>Non-Veg</label>
              <input type="checkbox"   value='non-veg' checked={category.includes('non-veg')} onChange={handleCategoryChange} />
            </div>
          </div>
        </div>

        <div className="checkInp">
          <label>Best Seller</label>
          <div className="inputsContainer">
            <div className="checboxContainer">
              <label>Yes</label>
              <input type="radio" name="bestSeller" value='true' checked={bestSeller === true} onChange={handleBestSeller} />
            </div>
            <div className="checboxContainer">
              <label>No</label>
              <input type="radio" name="bestSeller" value='false' checked={bestSeller === false} onChange={handleBestSeller} />
            </div>
          </div>
        </div>


        <label>Description</label>
        <input type="text" value={description} onChange={(e)=>setDescription(e.target.value)}/>
        <label>Product Image</label>
        <input type="file" ref={fileInputRef} onChange={handleImageUpload} />
        <br/>
        <div className="btnSubmit">
          <button type="submit">Submit</button>
        </div>
      </form>
    </div>
  )
}

export default AddProduct
