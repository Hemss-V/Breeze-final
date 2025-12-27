from google import genai
import os

# 1. Initialize the Client with your API Key
# It is best practice to use environment variables for security
api_key = os.environ.get("AIzaSyB7o00QtNhnl3_gdpNi8j7Jis-cGvGxeSI", "asdfghjkl")
client = genai.Client(api_key=api_key)

def get_citizen_advice(user_query: str):
    # 2. Define the refined system instructions and user prompt
    prompt = f"""
    Context: You are 'BreeZe AI', an expert environmental consultant for Chennai.
    Task: Suggest 3-4 specific actions with 'Pollution Reduction Percentages' (e.g., "Metro: 85% reduction").
    User Query: "{user_query}"
    
    Guidelines:
    - If they mention commuting (e.g., Egmore to Alandur), compare Metro, Bus, and Carpooling.
    - If they mention waste (e.g., dry leaves), warn about burning and suggest composting/mulching.
    - Keep it conversational but strictly data-driven.
    """
    
    # 3. Use the new models.generate_content method
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt
    )
    
    # 4. Access the result directly via the .text attribute
    return response.text

# Example test call
# print(get_citizen_advice("How can I get from Egmore to Alandur more sustainably?"))