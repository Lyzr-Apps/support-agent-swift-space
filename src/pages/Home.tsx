/**
 * Customer Support AI Assistant - Chat Interface
 *
 * RESPONSE STRUCTURE (from actual test):
 * - result.answer - Main answer text
 * - result.confidence_level - "low" | "medium" | "high"
 * - result.suggested_follow_ups - Array of follow-up questions
 * - result.sources_used - Array of sources (can be empty)
 * - result.needs_escalation - Boolean
 */

import { useState, useEffect, useRef } from 'react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Send, Bot, User, Minimize2, X, AlertCircle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

// =============================================================================
// Types based on ACTUAL test response
// =============================================================================

interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  confidence_level?: 'low' | 'medium' | 'high'
  suggested_follow_ups?: string[]
  sources_used?: any[]
  needs_escalation?: boolean
}

// =============================================================================
// Agent Configuration
// =============================================================================

const AGENT_ID = "697c085fbc6eb6293f5586c7"
const MAX_CHARS = 500

// Suggested questions for quick replies
const SUGGESTED_QUESTIONS = [
  "How do I reset my password?",
  "What are your business hours?",
  "How can I track my order?",
  "What is your return policy?"
]

// =============================================================================
// Helper Components (defined outside to prevent re-creation)
// =============================================================================

function ChatHeader() {
  return (
    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
          <Bot className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-lg font-semibold">Customer Support</h1>
          <p className="text-xs text-blue-100">AI Assistant</p>
        </div>
      </div>
      <div className="flex gap-2">
        <button className="p-2 hover:bg-white/10 rounded transition-colors">
          <Minimize2 className="h-4 w-4" />
        </button>
        <button className="p-2 hover:bg-white/10 rounded transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

function WelcomeMessage({ onQuickReply }: { onQuickReply: (question: string) => void }) {
  return (
    <div className="p-6 bg-gradient-to-br from-blue-50 to-white">
      <div className="flex gap-3 mb-4">
        <Avatar className="h-10 w-10 bg-blue-600">
          <AvatarFallback className="bg-blue-600 text-white">
            <Bot className="h-6 w-6" />
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <Card className="p-4 bg-white border-blue-100 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              Welcome! How can I help you today?
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              I'm here to assist you with any questions or concerns. Choose from these common topics or type your own question:
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((question, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  onClick={() => onQuickReply(question)}
                  className="text-xs border-blue-200 hover:bg-blue-50 hover:border-blue-300 text-blue-700"
                >
                  {question}
                </Button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 px-6 py-4">
      <Avatar className="h-10 w-10 bg-blue-600">
        <AvatarFallback className="bg-blue-600 text-white">
          <Bot className="h-6 w-6" />
        </AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <Card className="inline-block p-3 bg-gray-100 border-gray-200">
          <div className="flex gap-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </Card>
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'

  return (
    <div className={cn("flex gap-3 px-6 py-3", isUser && "flex-row-reverse")}>
      <Avatar className={cn("h-10 w-10", isUser ? "bg-blue-600" : "bg-blue-600")}>
        <AvatarFallback className={cn(isUser ? "bg-blue-600 text-white" : "bg-blue-600 text-white")}>
          {isUser ? <User className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
        </AvatarFallback>
      </Avatar>

      <div className={cn("flex-1 max-w-[80%]", isUser && "flex flex-col items-end")}>
        <Card className={cn(
          "inline-block p-4 shadow-sm",
          isUser
            ? "bg-blue-600 text-white border-blue-600"
            : "bg-white border-gray-200"
        )}>
          <p className={cn("text-sm whitespace-pre-wrap", isUser ? "text-white" : "text-gray-900")}>
            {message.content}
          </p>

          {/* Confidence Level Badge */}
          {!isUser && message.confidence_level && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <Badge
                variant={
                  message.confidence_level === 'high' ? 'default' :
                  message.confidence_level === 'medium' ? 'secondary' :
                  'outline'
                }
                className={cn(
                  "text-xs",
                  message.confidence_level === 'high' && "bg-green-100 text-green-800 border-green-200",
                  message.confidence_level === 'medium' && "bg-yellow-100 text-yellow-800 border-yellow-200",
                  message.confidence_level === 'low' && "bg-red-100 text-red-800 border-red-200"
                )}
              >
                {message.confidence_level.charAt(0).toUpperCase() + message.confidence_level.slice(1)} Confidence
              </Badge>
            </div>
          )}

          {/* Escalation Warning */}
          {!isUser && message.needs_escalation && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <div className="flex items-center gap-2 text-orange-700 bg-orange-50 px-3 py-2 rounded">
                <AlertCircle className="h-4 w-4" />
                <span className="text-xs font-medium">This may require human assistance</span>
              </div>
            </div>
          )}
        </Card>

        {/* Timestamp */}
        <p className="text-xs text-gray-500 mt-1 px-2">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>

        {/* Suggested Follow-ups */}
        {!isUser && message.suggested_follow_ups && message.suggested_follow_ups.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {message.suggested_follow_ups.map((followUp, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                onClick={() => {
                  const event = new CustomEvent('quickreply', { detail: followUp })
                  window.dispatchEvent(event)
                }}
                className="text-xs border-blue-200 hover:bg-blue-50 hover:border-blue-300 text-blue-700"
              >
                {followUp}
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// =============================================================================
// Main Component
// =============================================================================

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [showWelcome, setShowWelcome] = useState(true)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to latest message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isTyping])

  // Listen for quick reply events from follow-up buttons
  useEffect(() => {
    const handleQuickReply = (e: Event) => {
      const customEvent = e as CustomEvent<string>
      handleSendMessage(customEvent.detail)
    }

    window.addEventListener('quickreply', handleQuickReply)
    return () => window.removeEventListener('quickreply', handleQuickReply)
  }, [])

  const handleSendMessage = async (messageText?: string) => {
    const text = messageText || inputValue.trim()
    if (!text || isTyping) return

    // Hide welcome message on first interaction
    setShowWelcome(false)

    // Add user message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsTyping(true)

    try {
      // Call AI agent
      const result = await callAIAgent(text, AGENT_ID)

      if (result.success && result.response.status === 'success') {
        const agentData = result.response.result

        // Create agent message with actual response data
        const agentMessage: ChatMessage = {
          id: `agent-${Date.now()}`,
          role: 'agent',
          content: agentData.answer || 'I apologize, but I could not generate a response.',
          timestamp: new Date(),
          confidence_level: agentData.confidence_level,
          suggested_follow_ups: agentData.suggested_follow_ups,
          sources_used: agentData.sources_used,
          needs_escalation: agentData.needs_escalation
        }

        setMessages(prev => [...prev, agentMessage])
      } else {
        // Error response
        const errorMessage: ChatMessage = {
          id: `agent-${Date.now()}`,
          role: 'agent',
          content: result.response.message || 'I apologize, but I encountered an error. Please try again.',
          timestamp: new Date()
        }

        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      // Network error
      const errorMessage: ChatMessage = {
        id: `agent-${Date.now()}`,
        role: 'agent',
        content: 'I apologize, but I am having trouble connecting. Please check your internet connection and try again.',
        timestamp: new Date()
      }

      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsTyping(false)
      // Focus back on input
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleQuickReply = (question: string) => {
    handleSendMessage(question)
  }

  const remainingChars = MAX_CHARS - inputValue.length
  const canSend = inputValue.trim().length > 0 && remainingChars >= 0 && !isTyping

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl h-[90vh] flex flex-col bg-white rounded-lg shadow-2xl overflow-hidden">

        {/* Header */}
        <ChatHeader />

        {/* Chat Area */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto bg-gradient-to-br from-white to-blue-50/30"
        >
          {/* Welcome Section */}
          {showWelcome && <WelcomeMessage onQuickReply={handleQuickReply} />}

          {/* Messages */}
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {/* Typing Indicator */}
          {isTyping && <TypingIndicator />}
        </div>

        <Separator />

        {/* Input Bar */}
        <div className="p-4 bg-white">
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Type your message..."
                maxLength={MAX_CHARS}
                disabled={isTyping}
                className="resize-none border-gray-300 focus-visible:ring-blue-500"
              />
              <p className={cn(
                "text-xs mt-1 text-right transition-colors",
                remainingChars < 50 ? "text-orange-600" : "text-gray-500"
              )}>
                {remainingChars} characters remaining
              </p>
            </div>

            <Button
              onClick={() => handleSendMessage()}
              disabled={!canSend}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 h-10"
            >
              {isTyping ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
