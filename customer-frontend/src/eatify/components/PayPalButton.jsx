import React, { useEffect, useRef, useState } from "react";
import { API_URL } from "../api";

const PayPalButton = ({ amount, currency = "USD", onSuccess, onError, orderId }) => {
  const paypalRef = useRef();
  const [sdkReady, setSdkReady] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPayPalScript = async () => {
      try {
        const response = await fetch(`${API_URL}/payment/paypal/client-id`);
        const data = await response.json();

        if (!data.success || !data.clientId) {
          console.error("Failed to get PayPal client ID");
          setLoading(false);
          return;
        }

        if (window.paypal) {
          setSdkReady(true);
          setLoading(false);
          return;
        }

        const script = document.createElement("script");
        script.src = `https://www.paypal.com/sdk/js?client-id=${data.clientId}&currency=${currency}`;
        script.async = true;
        script.onload = () => {
          setSdkReady(true);
          setLoading(false);
        };
        script.onerror = () => {
          console.error("Failed to load PayPal SDK");
          setLoading(false);
        };
        document.body.appendChild(script);
      } catch (error) {
        console.error("Error loading PayPal:", error);
        setLoading(false);
      }
    };

    loadPayPalScript();
  }, [currency]);

  useEffect(() => {
    if (sdkReady && window.paypal && paypalRef.current) {
      paypalRef.current.innerHTML = "";

      window.paypal
        .Buttons({
          style: {
            layout: "vertical",
            color: "blue",
            shape: "rect",
            label: "paypal",
          },
          createOrder: async () => {
            try {
              const response = await fetch(`${API_URL}/payment/paypal/create-order`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  amount: amount,
                  currency: currency,
                  orderId: orderId,
                }),
              });
              const data = await response.json();

              if (data.success) {
                return data.orderID;
              } else {
                throw new Error(data.error || "Failed to create order");
              }
            } catch (error) {
              console.error("Create order error:", error);
              if (onError) onError(error);
              throw error;
            }
          },
          onApprove: async (data) => {
            try {
              const response = await fetch(`${API_URL}/payment/paypal/capture-payment`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  paypalOrderId: data.orderID,
                  orderId: orderId,
                }),
              });
              const result = await response.json();

              if (result.success) {
                if (onSuccess) onSuccess(result);
              } else {
                throw new Error(result.error || "Payment failed");
              }
            } catch (error) {
              console.error("Capture error:", error);
              if (onError) onError(error);
            }
          },
          onError: (err) => {
            console.error("PayPal error:", err);
            if (onError) onError(err);
          },
          onCancel: () => {
            console.log("Payment cancelled");
          },
        })
        .render(paypalRef.current);
    }
  }, [sdkReady, amount, currency, orderId, onSuccess, onError]);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "20px" }}>
        <p>Loading PayPal...</p>
      </div>
    );
  }

  if (!sdkReady) {
    return (
      <div style={{ textAlign: "center", padding: "20px", color: "#ef4444" }}>
        <p>PayPal not available. Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="paypal-button-container">
      <div ref={paypalRef}></div>
    </div>
  );
};

export default PayPalButton;
