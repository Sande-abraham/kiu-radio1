# Local Hosting Instructions for KIU Campus Radio & Portal

To run this application on your local computer, follow these steps:

## 1. Prerequisites
Ensure you have **Node.js** (v18 or higher) installed on your machine. You can download it from [nodejs.org](https://nodejs.org/).

## 2. Setup
1.  **Extract the ZIP**: Unzip the project folder you downloaded from AI Studio.
2.  **Open Terminal**: Open your terminal (Command Prompt, PowerShell, or Terminal) and navigate to the project folder.
3.  **Install Dependencies**:
    ```bash
    npm install
    ```

## 3. Environment Variables
Create a file named `.env` in the root of your project and add your Gemini API key:
```env
VITE_GEMINI_API_KEY=your_actual_key_here
```
*(Note: The Firebase configuration is already included in `firebase-applet-config.json`, so you don't need to add it to the .env file).*

## 4. Run the Application
Start the development server:
```bash
npm run dev
```
The application will be available at `http://localhost:3000` (or the port shown in your terminal).

## 5. Firebase Storage (Free Tier)
If you are seeing messages about payment for Firebase Storage:
*   **Spark Plan**: Firebase has a **Free (Spark) Plan** that includes 5GB of storage. You do NOT need a credit card for this.
*   **Quota Exceeded**: If you have uploaded many large videos, you might have hit the 5GB limit.
*   **Recommendation**: For large videos, we recommend uploading them to **YouTube** or **Google Drive** and pasting the link into the "Video URL" field instead of uploading the file directly. This will keep your storage usage low and free forever.

## 6. Firebase Rules
If you haven't already, make sure you have published the **Firestore Rules** and **Storage Rules** in your Firebase Console as instructed in the previous steps.
