# CS Assistant - WhatsApp AI Bot

## Overview

CS Assistant is a comprehensive multi-platform AI bot developed by Cool Shot Systems for Heritage Oladoye. It integrates with custom AI APIs to provide intelligent conversational responses through both WhatsApp Web and Telegram. The application serves as a multi-functional assistant capable of handling natural conversations, image generation and analysis, translations, note management, reminders, creative content generation, code analysis, and professional growth assistance. It uses a file-based JSON storage system with automated reminder notifications.

## User Preferences

- Preferred communication style: Simple, everyday language
- Bot should work like Meta AI - no prefixes or commands needed, understand natural intent
- Only works in direct messages, not group chats
- Remember user names for personalized interactions
- No limitations or restrictions on features
- Connect to WhatsApp phone number: 09135600014 (234-913-560-0014)
- Connect to Telegram user ID: 7858100417

## System Architecture

### Core Application Structure
- **Express.js Server**: RESTful API server with security middleware (Helmet, CORS)
- **WhatsApp Integration**: Uses whatsapp-web.js library with Puppeteer for browser automation
- **Modular Service Architecture**: Separated concerns with dedicated services for AI, database, WhatsApp operations, translations, notes, and reminders

### Authentication & Session Management
- **LocalAuth Strategy**: Persistent WhatsApp Web sessions using local storage
- **QR Code Authentication**: Terminal-based QR code display for initial setup
- **Owner Recognition**: Special command handling for designated owner user

### Data Storage Design
- **File-based JSON Database**: Simple JSON files for data persistence without external database dependencies
- **In-Memory Caching**: Map-based caching for users, notes, and reminders data
- **Data Directory Structure**: Organized data storage in dedicated directory with separate files for different data types

### AI Service Integration
- **OpenAI GPT-4o**: Primary AI model for conversational responses and image analysis
- **Vision Capabilities**: Image analysis through OpenAI's vision API
- **Translation Service**: AI-powered text translation with language detection
- **Context-Aware Responses**: User context integration for personalized interactions

### Message Processing Pipeline
- **Centralized Message Handler**: Single entry point for all message types and routing
- **Command Detection**: Pattern matching for specific commands (notes, reminders, translations)
- **Owner Command Handling**: Elevated permissions for administrative functions
- **Error Handling**: Comprehensive error logging and user-friendly error messages

### Scheduling & Automation
- **Node-Cron Integration**: Minute-based reminder checking and notification system
- **Callback Architecture**: Flexible reminder notification system with callback functions
- **Automated Cleanup**: Reminder completion and cleanup processes

### Logging & Monitoring
- **Custom Logger**: File-based logging with configurable log levels
- **Structured Logging**: JSON-formatted logs with metadata for better debugging
- **Error Tracking**: Comprehensive error logging across all services

## External Dependencies

### Primary AI Services
- **OpenAI API**: GPT-4o model for conversational AI, image analysis, and translations
- **Required Environment Variables**: OPENAI_API_KEY

### WhatsApp Integration
- **WhatsApp Web.js**: Browser automation for WhatsApp Web interface
- **Puppeteer**: Headless Chrome instance for WhatsApp Web interaction
- **QR Code Terminal**: Terminal QR code generation for authentication

### Telegram Integration
- **node-telegram-bot-api**: Official Telegram Bot API client for Node.js
- **Polling-based**: Real-time message polling for instant responses
- **User ID Filtering**: Restricted access to specific Telegram user ID (7858100417)

### System Dependencies
- **Node.js Runtime**: JavaScript runtime environment
- **File System**: Local file storage for JSON database and logs
- **Process Environment**: Environment variable configuration for API keys and settings

### Development & Security
- **Express.js Framework**: Web server with middleware support
- **Helmet**: Security headers and protection middleware
- **CORS**: Cross-origin request handling
- **dotenv**: Environment variable management
- **mime-types**: File type detection and handling

### Optional Integrations
- **Cron Scheduling**: node-cron for automated reminder notifications
- **Session Management**: Configurable session storage for WhatsApp authentication