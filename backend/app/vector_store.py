from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct
from sentence_transformers import SentenceTransformer
from typing import List
import hashlib


# Initialize Qdrant client and embedding model
qdrant = QdrantClient(host="localhost", port=6333)
model = SentenceTransformer("all-MiniLM-L6-v2")  # Use better model if needed

VECTOR_DIM = 384  # Dimension for all-MiniLM-L6-v2

def ensure_collection(course_id: int) -> str:
    """
    Ensure a Qdrant collection exists for the given course.
    """
    collection_name = f"course_{course_id}"
    if not qdrant.collection_exists(collection_name=collection_name):
        qdrant.create_collection(
            collection_name=collection_name,
            vectors_config=VectorParams(
                size=VECTOR_DIM,
                distance=Distance.COSINE
            )
        )
    return collection_name

def embed_text(text: str) -> List[float]:
    """
    Convert input text to embedding vector.
    """
    return model.encode(text).tolist()

def index_course_chunks(course_id: int, chunks: List[str]) -> None:
    """
    Embed and index a list of text chunks into Qdrant for a specific course.
    """
    collection = ensure_collection(course_id)
    points: List[PointStruct] = []

    for chunk in chunks:
        vector = embed_text(chunk)
        uid = int(hashlib.md5(chunk.encode()).hexdigest(), 16) % (10 ** 16)  # Stable UID
        points.append(
            PointStruct(
                id=uid,
                vector=vector,
                payload={"text": chunk}
            )
        )

    qdrant.upsert(collection_name=collection, points=points)

def search_course(course_id: int, query: str, top_k: int = 5) -> List[str]:
    """
    Search top-k relevant chunks from course-specific Qdrant collection.
    """
    collection = f"course_{course_id}"
    query_vec = embed_text(query)
    results = qdrant.search(
        collection_name=collection,
        query_vector=query_vec,
        limit=top_k
    )
    return [hit.payload.get("text", "") for hit in results if "text" in hit.payload]

def delete_course_collection(course_id: int):
    collection_name = f"course_{course_id}"
    if qdrant.collection_exists(collection_name):
        qdrant.delete_collection(collection_name=collection_name)
