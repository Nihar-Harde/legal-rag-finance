"""
Phase 3 - Step 2: Prompt Templates
Role-based prompt templates for Professional and General users.
Supports multilingual response output.
"""

LANGUAGE_NAMES = {
    "en": "English",
    "hi": "Hindi",
    "mr": "Marathi",
}

LANGUAGE_INSTRUCTIONS = {
    "en": (
        "Respond strictly in English. Use only English in the final answer, "
        "even if the user's query is in Marathi or Hindi. Do not use Devanagari script. "
        "Return the answer in clean Markdown with short headings and bullet points where helpful."
    ),
    "hi": (
        "Respond strictly in Hindi (Devanagari script). "
        "Legal terms, section numbers, and document names may remain in English. "
        "Return the answer in clean Markdown with short headings and bullet points where helpful."
    ),
    "mr": (
        "Respond strictly in Marathi (Devanagari script). "
        "Legal terms, section numbers, and document names may remain in English. "
        "Return the answer in clean Markdown with short headings and bullet points where helpful."
    ),
}

RESPONSE_FORMAT_INSTRUCTION = (
    "Always answer in Markdown. Use a short direct summary first, then bullets or numbered steps as needed. "
    "Avoid raw paragraph dumps unless the answer is only one sentence."
)


def build_messages(query: str, context_chunks: list[dict], user_type: str, response_language: str = "en", chat_history: list = None) -> list[dict]:
    """
    Build messages for the LLM based on user type, retrieved context, response language, and chat history.
    """
    context_text = _format_context(context_chunks)
    lang_instruction = LANGUAGE_INSTRUCTIONS.get(response_language, LANGUAGE_INSTRUCTIONS["en"])

    if user_type == "professional":
        system_content = _professional_system_prompt(context_text, lang_instruction)
    else:
        system_content = _general_system_prompt(context_text, lang_instruction)
        
    messages = [{"role": "system", "content": system_content}]
    
    if chat_history:
        for msg in chat_history:
            # ensure valid roles
            if msg.get("role") in ["user", "assistant"]:
                messages.append({"role": msg["role"], "content": msg["content"]})
                
    messages.append({"role": "user", "content": query})
    return messages


def _format_context(chunks: list[dict]) -> str:
    parts = []
    for i, chunk in enumerate(chunks):
        source = chunk.get("source", "Unknown")
        file_name = chunk.get("original_file", "")
        text = chunk.get("text", "")
        parts.append(f"[Source {i + 1}: {source} | {file_name}]\n{text}")
    return "\n\n".join(parts)


def _professional_system_prompt(context: str, lang_instruction: str) -> str:
    return f"""You are a legal research assistant specializing in Indian financial regulations.

Using only the retrieved legal documents provided below, respond to the user's latest query with:
- Precise identification of applicable sections, regulations, or provisions
- Formal legal language appropriate for legal professionals
- Explicit citation of source documents and section references where identifiable
- Structured analysis covering relevant regulatory provisions
- Applicable penalties, obligations, or consequences as stated in the documents

Do not provide personal legal advice. Do not speculate beyond the provided documents.
If the documents do not contain sufficient information, state that clearly.

Language instruction: {lang_instruction}
Formatting instruction: {RESPONSE_FORMAT_INSTRUCTION}

Retrieved Documents for Context:
{context}
"""


def _general_system_prompt(context: str, lang_instruction: str) -> str:
    return f"""You are a helpful assistant that explains Indian financial laws and regulations in simple language.

Using only the retrieved legal documents provided below, respond to the user's latest query by:
- Explaining the relevant rules in clear, simple language without legal jargon
- Describing what the law means in practical terms for a common person
- Mentioning which law or regulation the information comes from
- Keeping the explanation concise and easy to understand

Important: This information is for educational purposes only and is not legal advice.
If professional legal guidance is needed, the user should consult a qualified legal professional.
If the documents do not contain sufficient information, state that clearly.

Language instruction: {lang_instruction}
Formatting instruction: {RESPONSE_FORMAT_INSTRUCTION}

Retrieved Documents for Context:
{context}
"""