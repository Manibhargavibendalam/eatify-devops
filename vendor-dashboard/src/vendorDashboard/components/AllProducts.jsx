import React, { useState, useEffect } from "react";
import { API_URL } from "../helpers(data)/apiPath";

const AllProducts = () => {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    const firmId = localStorage.getItem("firmId");

    if (!firmId) return;

    async function loadProducts() {
      try {
        const response = await fetch(
          `${API_URL}/product/${firmId}/products`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setProducts(data.products || []);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to fetch products", error);
        }
      }
    }

    loadProducts();

    return () => controller.abort();
  }, []);

  const deleteProductById=async(productId)=>{
     // Ask for confirmation BEFORE deleting
     const confirmed = window.confirm("Are you sure you want to delete this product?");
     
     if (!confirmed) {
       console.log('Delete cancelled by user');
       return; // User clicked "Cancel"
     }
     
     try { 
      console.log('Deleting product:', productId);
      const loginToken = localStorage.getItem("loginToken");

      if (!loginToken) {
        alert("Please login first");
        return;
      }

      const response = await fetch(`${API_URL}/product/${productId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${loginToken}`
        }
      });
      
      console.log('Delete response status:', response.status);
      
      const data = await response.json().catch(() => ({}));
      console.log('Delete response data:', data);
      
      if(response.ok && data.success){
        // Update the UI by removing the deleted product
        setProducts(prevProducts => prevProducts.filter(product => product._id !== productId));
        alert("Product deleted successfully");
      } else {
        console.error('Delete failed:', data);
        alert("Failed to delete product: " + (data.error || 'Server error'));
      }
      
     } catch (error) {
        console.error('Failed to delete product:', error);
        alert("Failed to delete product");
     }
  }


  return (
    <div className="allProductsSection">
      <h2>All Products</h2>
      {products.length === 0 ? (
        <p style={{textAlign: 'center', color: '#718096'}}>No products added yet</p>
      ) : (
        <table className="product-table">
          <thead>
            <tr>
              <th>Product Name</th>
              <th>Price</th>
              <th>Image</th>
              <th>Delete</th>
            </tr>
          </thead>
          <tbody>
               {
                products.map((item)=>{
                  return(
                    <>
                      <tr key={item._id}>
                        <td>{item.productName}</td>
                        <td>{item.price}</td>
                        <td>
                          {
                            item.image && (
                              <img src={`${API_URL}/uploads/${item.image}`}
                                   alt={item.productName}
                                   style={{ width: '50px', height: '50px' }}
                              />
                            )
                          }
                          </td>
                          <td>
                            <button onClick={() => deleteProductById(item._id)}>Delete</button>
                          </td>
                      </tr>
                    </>
                  )
                })
               }
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AllProducts;
