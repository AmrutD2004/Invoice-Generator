import React, { useEffect, useState } from 'react'
import { Lightbulb } from 'lucide-react'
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

    const client = new OpenAI({
        baseURL: "https://openrouter.ai/api/v1",
        apiKey: import.meta.env.VITE_API_KEY,
        dangerouslyAllowBrowser: true
    });

    const fetchInvoices = async (id) => {
        const response = await axios.get(`https://invoicgenerator.pythonanywhere.com/api/all-invoices/${id}`)
        const data = response.data
        setInvoiceData(data)

    }

    const getAiInsights = async () => {
    setLoading(true)
    try {
        const response = await client.chat.completions.create({
            model: "nvidia/nemotron-3-ultra-550b-a55b:free",
            messages: [
                {
                    role: "system",
                    content: `Analyze the given invoice data and generate meaningful insights in exactly 3 sentences.
Return ONLY valid JSON in this exact format, with no text outside the JSON:
{"insights": ["sentence 1", "sentence 2", "sentence 3"]}`
                },
                { role: "user", content: JSON.stringify(invoiceData) }
            ]
        });

        let raw = response.choices[0].message.content.trim();
        raw = raw.replace(/```json/g, "").replace(/```/g, "").trim();

        const parsed = JSON.parse(raw);
        let insights = parsed.insights;

        if (typeof insights === "string") {
            insights = insights
                .split(/(?<=[.!?])\s+(?=[A-Z])/)
                .map(s => s.trim())
                .filter(Boolean);
        }

        setAiInsights(Array.isArray(insights) ? insights : []);
    } catch (error) {
        toast.error("Something went wrong")
        console.log(error)
    } finally {
        setLoading(false)
    }
}
    useEffect(() => {
        if (userID) {
            fetchInvoices(userID)
        }
    }, [])

    useEffect(() => {
        if (invoiceData.length > 0) {
            getAiInsights()
        }
    }, [invoiceData])


    return (
        <div className='p-5 shadow-md rounded-xl bg-white gap-3 '>
            <div className="p-1.5 bg-transparent rounded-lg inline-flex gap-3 items-center">
                <Lightbulb className="text-yellow-500" size={28} />
                <h1 className='text-xl tracking-tighter leading-tight text-neutral-700 text-shadow-sm underline'>AI Insights</h1>
            </div>
            <div className='flex flex-col gap-3 ms-4 mt-3'>
                {loading ? (
                    <div>
                        <Skeleton count={3} height={20} style={{ marginBottom: "10px" }}/>
                    </div>
                ) : (
                    <ul className="list-disc ms-6 text-neutral-700 space-y-2">
                        {aiInsights.map((point, index) => (
                            <li key={index}>{point}</li>
                        ))}
                    </ul>
                )}


            </div>
        </div>
    )
}

export default AiInsights
