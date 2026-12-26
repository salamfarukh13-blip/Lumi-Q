'use client'

import { useState } from 'react'
import { API_BASE } from '../lib/api'

interface AIDoctorChatProps {
  skinType?: string
  metrics?: Record<string, number>
}

interface Message {
  sender: 'user' | 'ai'
  text: string
}

export default function AIDoctorChat({ skinType = 'Combination Skin', metrics = {} }: AIDoctorChatProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [inputMsg, setInputMsg] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'ai',
      text: `Hello! I am your Lumi Q AI Skincare Consultant. I have reviewed your ${skinType} profile. What questions do you have about your routine or ingredients? (I give general skincare guidance, not medical advice. For persistent or severe skin problems, please see a dermatologist.)`,
    },
  ])
  const [loading, setLoading] = useState(false)

  const handleSendMessage = async () => {
    if (!inputMsg.trim() || loading) return

    const userText = inputMsg
    setInputMsg('')
    setMessages((prev) => [...prev, { sender: 'user', text: userText }])
    setLoading(true)

    try {
      const res = await fetch(`${API_BASE}/api/v1/chat/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          skin_type: skinType,
          metrics,
        }),
      })

      const data = await res.json()
      setMessages((prev) => [...prev, { sender: 'ai', text: data.reply }])
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: 'ai', text: 'I am having trouble connecting to the backend doctor engine. Please check if Uvicorn is active.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Floating Action Launcher Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 right-5 z-40 bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold p-3.5 rounded-full shadow-2xl flex items-center space-x-2 transition transform hover:scale-105"
        >
          <span className="text-lg">🩺</span>
          <span className="text-xs font-bold">Ask AI Doctor</span>
        </button>
      )}

      {/* Interactive Chat Window Drawer */}
      {isOpen && (
        <div className="fixed bottom-20 right-5 z-50 w-80 md:w-96 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-xs">
          {/* Header */}
          <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <span className="text-base">🩺</span>
              <div>
                <h3 className="font-bold text-white text-xs">AI Doctor Consultation</h3>
                <span className="text-[10px] text-teal-400 font-semibold">Active Profile: {skinType}</span>
                <span className="block text-[9px] text-slate-500">General guidance only · not medical advice</span>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white font-bold text-sm">
              ✕
            </button>
          </div>

          {/* Messages Area */}
          <div className="p-4 h-64 overflow-y-auto space-y-3 bg-slate-950/50">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-teal-500 text-slate-950 font-medium rounded-br-none'
                      : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-bl-none'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-slate-500 italic text-[10px]">AI Doctor is thinking...</div>
            )}
          </div>

          {/* Input Bar */}
          <div className="p-3 bg-slate-950 border-t border-slate-800 flex space-x-2">
            <input
              type="text"
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask about active ingredients or routines..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-teal-500"
            />
            <button
              onClick={handleSendMessage}
              className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-3 py-2 rounded-xl transition"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </>
  )
}