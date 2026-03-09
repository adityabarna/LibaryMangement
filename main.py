from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uuid
import sys
import os

# Ensure the backend folder is in the python path so it finds database.py
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import database

# (Optional) For running directly from the editor
import uvicorn
app = FastAPI(title="Library Management API")

# Enable CORS for the frontend (which runs on a file:// URL or any local server)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

# Initialize Database
database.create_tables()

# Pydantic models for request bodies
class BookCreate(BaseModel):
    title: str
    author: str
    isbn: str

class BookUpdateStatus(BaseModel):
    status: str

@app.get("/books")
def get_books():
    """Fetch all books from the database."""
    return database.view_all_books()

@app.post("/books")
def add_new_book(book: BookCreate):
    """Add a new book to the database."""
    book_id = uuid.uuid4().hex[:8]  # Generate short unique ID
    success = database.add_book(book_id, book.title, book.author, book.isbn)
    if not success:
        raise HTTPException(status_code=400, detail="Book with this ISBN may already exist.")
    return {"id": book_id, "message": "Book added successfully"}

@app.put("/books/{book_id}/status")
def toggle_book_status(book_id: str, status_update: BookUpdateStatus):
    """Update the status of a specific book (Available / Issued)."""
    database.update_status(book_id, status_update.status)
    return {"message": "Status updated"}

@app.delete("/books/{book_id}")
def delete_book_by_id(book_id: str):
    """Delete a book from the database."""
    database.delete_book(book_id)
    return {"message": "Book deleted"}

if __name__ == "__main__":
    uvicorn.run("main:app", port=8000, reload=True)
