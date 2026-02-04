const Stripe = require('stripe');
require('dotenv').config();

const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

exports.createPaymentIntent = async (req, res) => {
    try {
        const { amount, currency = 'inr' } = req.body;

        if (!amount) {
            return res.status(400).json({ message: "Amount is required" });
        }

        // Create a PaymentIntent with the order amount and currency
        // Stripe expects amount in smallest currency unit (e.g., paise for INR)
        // We assume 'amount' passed from frontend is in RUPEES (e.g., 499), so we multiply by 100.
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount * 100),
            currency: currency,
            description: 'LMS Course Enrollment', // Required for Indian exports
            shipping: {
                name: 'Test Student',
                address: {
                    line1: '123 Test Street',
                    city: 'Bangalore',
                    state: 'KA',
                    postal_code: '560001',
                    country: 'IN',
                },
            },
            automatic_payment_methods: {
                enabled: true,
            },
        });

        res.json({
            clientSecret: paymentIntent.client_secret,
        });
    } catch (error) {
        console.error("Stripe Error:", error);
        if (error.type === 'StripeInvalidRequestError') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: error.message });
    }
};
