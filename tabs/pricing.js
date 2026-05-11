async function handleCheckout() {
  try {
    // Get the backend URL from environment or use default
    const backendUrl = 'http://localhost:8000' // Will be configurable in production
    
    const response = await fetch(`${backendUrl}/create-checkout-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        priceId: 'premium-monthly', // This will be mapped on the backend
      }),
    })

    const { url } = await response.json()
    window.location.href = url
  } catch (error) {
    console.error('Checkout error:', error)
    alert('Failed to start checkout. Please try again.')
  }
}
