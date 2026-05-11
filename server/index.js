require('dotenv').config()
const express = require('express')
const cors = require('cors')
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)

const app = express()
const PORT = process.env.PORT || 8000

// Middleware
app.use(cors())
app.use(express.json())

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Create Stripe Checkout Session
app.post('/create-checkout-session', async (req, res) => {
  try {
    const { priceId } = req.body

    // Map internal price IDs to Stripe price IDs
    // In production, these would be real Stripe Price IDs
    const priceMap = {
      'premium-monthly': process.env.STRIPE_PREMIUM_PRICE_ID || 'price_premium_monthly',
    }

    const stripePriceId = priceMap[priceId]
    if (!stripePriceId) {
      return res.status(400).json({ error: 'Invalid price ID' })
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: stripePriceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/cancel`,
      metadata: {
        product: 'hn-comment-monetizer-premium',
      },
    })

    res.json({ url: session.url })
  } catch (error) {
    console.error('Checkout session error:', error)
    res.status(500).json({ error: error.message })
  }
})

// Webhook handler for Stripe events
app.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature']
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!webhookSecret) {
    console.warn('WARNING: Webhook secret not configured')
    return res.status(400).send('Webhook secret not configured')
  }

  let event

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret)
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message)
    return res.status(400).send(`Webhook Error: ${err.message}`)
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object
      console.log('Payment successful:', session.id)
      // TODO: Activate premium features for user
      // This would typically update a database record
      break

    case 'customer.subscription.deleted':
      const subscription = event.data.object
      console.log('Subscription cancelled:', subscription.id)
      // TODO: Deactivate premium features
      break

    default:
      console.log(`Unhandled event type: ${event.type}`)
  }

  res.json({ received: true })
})

// Success page
app.get('/success', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Payment Successful</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          margin: 0;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          text-align: center;
        }
        .container {
          padding: 40px;
        }
        h1 {
          font-size: 48px;
          margin-bottom: 16px;
        }
        p {
          font-size: 20px;
          opacity: 0.9;
          margin-bottom: 32px;
        }
        button {
          padding: 16px 32px;
          background: #ff6600;
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
        }
        button:hover {
          background: #ff7722;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🎉 Welcome to Premium!</h1>
        <p>Your payment was successful. You now have unlimited access to all premium features.</p>
        <button onclick="window.close()">Return to Extension</button>
      </div>
    </body>
    </html>
  `)
})

// Cancel page
app.get('/cancel', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Payment Cancelled</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          margin: 0;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          text-align: center;
        }
        .container {
          padding: 40px;
        }
        h1 {
          font-size: 48px;
          margin-bottom: 16px;
        }
        p {
          font-size: 20px;
          opacity: 0.9;
          margin-bottom: 32px;
        }
        button {
          padding: 16px 32px;
          background: white;
          color: #667eea;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          margin: 0 8px;
        }
        button:hover {
          opacity: 0.9;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Payment Cancelled</h1>
        <p>No worries! You can upgrade anytime from the extension.</p>
        <button onclick="window.history.back()">Try Again</button>
        <button onclick="window.close()">Return to Extension</button>
      </div>
    </body>
    </html>
  `)
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
  console.log(`Stripe configured: ${!!process.env.STRIPE_SECRET_KEY}`)
})
