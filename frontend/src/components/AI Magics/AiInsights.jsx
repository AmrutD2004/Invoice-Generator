
import React, { useEffect, useState } from 'react'
import { Lightbulb, Sparkles, RefreshCw } from 'lucide-react'
import OpenAI from "openai";
import axios from 'axios';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton'
import 'react-loading-skeleton/dist/skeleton.css'

const AiInsights = () => {
    const userID = localStorage.getItem('userID')

    const [invoiceData, setInvoiceData] = useState([])
    const [aiInsights, setAiInsights] = useState([])
    const [loading, setLoading] = useState(false)
    const [fetchingInvoices, setFetchingInvoices] = useState(true)
    const [hasGenerated, setHasGenerated] = useState(false)

    const client = new OpenAI({
        baseURL: "https://openrouter.ai/api/v1",
        apiKey: import.meta.env.VITE_API_KEY,
        dangerouslyAllowBrowser: true
    });

    // Fetch invoice data
    useEffect(() => {
        const fetchInvoices = async () => {
            try {
                const response = await axios.get(
                    `https://invoicgenerator.pythonanywhere.com/api/all-invoices/${userID}`
                )

                setInvoiceData(response.data)

            } catch (error) {
                toast.error("Unable to fetch invoice data")
                console.log(error)
            } finally {
                setFetchingInvoices(false)
            }
        }

        if (userID) {
            fetchInvoices()
        } else {
            setFetchingInvoices(false)
        }
    }, [userID])


    // Generate AI Insights only when requested
    const getAiInsights = async () => {
        if (invoiceData.length === 0) {
            toast.error("No invoice data available")
            return
        }

        setLoading(true)

        try {
            const response = await client.chat.completions.create({
                model: "nvidia/nemotron-3-ultra-550b-a55b:free",
                messages: [
                    {
                        role: "system",
                        content: `Analyze the given invoice data and generate meaningful insights in exactly 3 sentences.

Return ONLY valid JSON in this exact format:
{"insights": ["sentence 1", "sentence 2", "sentence 3"]}`
                    },
                    {
                        role: "user",
                        content: JSON.stringify(invoiceData)
                    }
                ]
            });

            let raw = response.choices[0].message.content.trim();

            raw = raw.replace(/```json/g, "")
                     .replace(/```/g, "")
                     .trim();

            const parsed = JSON.parse(raw);

            let insights = parsed.insights;

            if (typeof insights === "string") {
                insights = insights
                    .split(/(?<=[.!?])\s+(?=[A-Z])/)
                    .map(s => s.trim())
                    .filter(Boolean);
            }

            if (!Array.isArray(insights)) {
                throw new Error("Invalid AI response format")
            }

            setAiInsights(insights)
            setHasGenerated(true)

        } catch (error) {
            toast.error("Something went wrong while generating insights")
            console.log(error)
        } finally {
            setLoading(false)
        }
    }


    return (
        <div className='p-6 shadow-md rounded-xl bg-white'>

            {/* HEADER */}
            <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-amber-100 rounded-lg">
                    <Lightbulb className="text-amber-600" size={25} />
                </div>

                <div>
                    <h1 className='text-xl font-semibold text-neutral-800'>
                        AI-Powered Business Insights
                    </h1>

                    <p className='text-sm text-neutral-500'>
                        Smart analysis of your business finances
                    </p>
                </div>
            </div>


            {/* INITIAL INVITATION */}
            {!hasGenerated && !loading && (
                <div>
                    <h2 className='text-lg font-semibold text-neutral-800 mb-2'>
                        Make smarter business decisions with AI.
                    </h2>

                    <p className='text-neutral-600 text-sm leading-relaxed mb-5'>
                        Get intelligent insights from your invoices,
                        payments, outstanding balances, and sales trends.
                        Discover patterns and opportunities to improve
                        your business.
                    </p>

                    <div className='grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5'>

                        <div className='p-3 bg-gray-50 rounded-lg'>
                            <Sparkles size={19} className='text-amber-500 mb-2'/>
                            <p className='text-sm font-medium text-neutral-700'>
                                Financial Analysis
                            </p>
                        </div>

                        <div className='p-3 bg-gray-50 rounded-lg'>
                            <Lightbulb size={19} className='text-amber-500 mb-2'/>
                            <p className='text-sm font-medium text-neutral-700'>
                                Payment Insights
                            </p>
                        </div>

                        <div className='p-3 bg-gray-50 rounded-lg'>
                            <RefreshCw size={19} className='text-amber-500 mb-2'/>
                            <p className='text-sm font-medium text-neutral-700'>
                                Sales Trends
                            </p>
                        </div>

                    </div>

                    <button
                        onClick={getAiInsights}
                        disabled={fetchingInvoices || invoiceData.length === 0}
                        className='flex items-center gap-2 px-5 py-2.5
                        bg-[#8a0194] rounded-lg hover:bg-[#6b0074] text-white
                         font-medium transition disabled:opacity-50'
                    >
                        <Sparkles size={18}/>

                        {fetchingInvoices
                            ? "Loading invoice data..."
                            : "Generate AI Insights"
                        }
                    </button>

                    <p className='text-xs text-neutral-400 mt-3'>
                        AI-generated insights based on your business invoice data.
                    </p>
                </div>
            )}


            {/* LOADING */}
            {loading && (
                <div className='mt-4'>
                    <div className='flex items-center gap-2 mb-4'>
                        <Sparkles size={18} className='text-amber-500'/>
                        <p className='text-sm font-medium text-neutral-600'>
                            Analyzing your business data...
                        </p>
                    </div>

                    <Skeleton count={3} height={20}
                        style={{ marginBottom: "12px" }}/>
                </div>
            )}


            {/* GENERATED INSIGHTS */}
            {hasGenerated && !loading && (
                <>
                    <ul className="list-disc ms-6 text-neutral-700 space-y-3">
                        {aiInsights.map((point, index) => (
                            <li key={index}>{point}</li>
                        ))}
                    </ul>

                    <div className='border-t mt-5 pt-4'>
                        <button
                            onClick={getAiInsights}
                            disabled={loading}
                            className='flex items-center gap-2 text-sm
                            font-medium text-neutral-600 hover:text-black
                            transition'
                        >
                            <RefreshCw size={16}/>
                            Regenerate Insights
                        </button>
                    </div>
                </>
            )}

        </div>
    )
}

export default AiInsights
