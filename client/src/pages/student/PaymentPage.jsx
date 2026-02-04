import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { getCourseDetails, enrollInCourse } from '../../services/student.service';
import Card from '../../components/ui/Card';
import api from '../../api/axios'; // For payment intent call

// Initialize Stripe outside of component
const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

const CheckoutForm = ({ course, clientSecret }) => {
    const stripe = useStripe();
    const elements = useElements();
    const [message, setMessage] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!stripe || !elements) return;

        setIsProcessing(true);

        const { error, paymentIntent } = await stripe.confirmPayment({
            elements,
            confirmParams: {
                // Return URL is required for some payment methods, but we handle logic inline if redirect: 'if_required'
                return_url: window.location.origin + '/student/courses',
            },
            redirect: 'if_required'
        });

        if (error) {
            setMessage(error.message);
            setIsProcessing(false);
        } else if (paymentIntent && paymentIntent.status === 'succeeded') {
            setMessage("Payment Status: " + paymentIntent.status);

            // Call Backend to Enroll
            try {
                await enrollInCourse(course._id, {
                    status: 'success',
                    transactionId: paymentIntent.id,
                    method: 'Stripe'
                });
                toast.success('Payment Successful! Enrolled in course.');
                navigate(`/student/courses?id=${course._id}`);
            } catch (enrollError) {
                toast.error("Payment succeeded but enrollment failed. Contact support.");
                console.error(enrollError);
                setIsProcessing(false);
            }
        } else {
            setMessage("Unexpected state");
            setIsProcessing(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <PaymentElement />
            {message && <div className="text-red-500 text-sm mt-2">{message}</div>}
            <button
                disabled={isProcessing || !stripe || !elements}
                className={`w-full py-3 rounded-xl font-bold text-white shadow-lg transition-all ${isProcessing ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
                {isProcessing ? "Processing..." : `Pay ₹${course.price}`}
            </button>
        </form>
    );
};

const PaymentPage = () => {
    const { courseId } = useParams();
    const navigate = useNavigate();

    const [course, setCourse] = useState(null);
    const [clientSecret, setClientSecret] = useState("");
    const [loading, setLoading] = useState(true);

    const options = React.useMemo(() => ({
        clientSecret,
        appearance: {
            theme: 'stripe',
            variables: { colorPrimary: '#0ea5e9' },
        },
    }), [clientSecret]);

    useEffect(() => {
        loadCourse();
    }, [courseId]);

    const loadCourse = async () => {
        try {
            const data = await getCourseDetails(courseId);
            setCourse(data.course);

            if (data.isEnrolled) {
                toast.success("Already enrolled!");
                navigate(`/student/courses?id=${courseId}`);
                return;
            }

            // Fetch Payment Intent
            if (data.course.price > 0) {
                console.log("Creating payment intent. Price:", data.course.price, "Type:", typeof data.course.price);
                const res = await api.post('/payment/create-payment-intent', {
                    amount: Number(data.course.price),
                    currency: 'inr'
                });
                setClientSecret(res.data.clientSecret);
            }

        } catch (error) {
            console.error(error);
            toast.error("Failed to load payment details");
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-10 text-center">Loading...</div>;
    if (!course) return <div className="p-10 text-center">Course not found</div>;



    return (
        <div className="max-w-4xl mx-auto py-10 px-4">
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Stripe Checkout</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Summary */}
                <div className="space-y-6">
                    <Card title="Order Summary">
                        <div className="space-y-4">
                            <h3 className="font-bold text-xl">{course.title}</h3>
                            <div className="flex justify-between font-bold text-2xl text-blue-600">
                                <span>Total</span>
                                <span>₹{course.price}</span>
                            </div>
                        </div>
                    </Card>
                    <div className="bg-green-50 p-4 rounded-xl text-sm text-green-700">
                        🔒 Secured by Stripe
                    </div>
                </div>

                {/* Form */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
                    {clientSecret && (
                        <Elements options={options} stripe={stripePromise}>
                            <CheckoutForm course={course} clientSecret={clientSecret} />
                        </Elements>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PaymentPage;
