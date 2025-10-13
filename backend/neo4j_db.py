import atexit
from neo4j import GraphDatabase

class Neo4jConnection:
    """Neo4j database connection manager"""

    def __init__(self):
        self.driver = None

    def init_app(self, app):
        """Initialize Neo4j connection with Flask app"""
        uri = app.config['NEO4J_URI']
        username = app.config['NEO4J_USERNAME']
        password = app.config['NEO4J_PASSWORD']

        # Configure driver with production-ready settings
        self.driver = GraphDatabase.driver(
            uri,
            auth=(username, password),
            max_connection_lifetime=300,    # 5 minutes - cycle connections frequently
            max_connection_pool_size=50,    # Increased pool size
            connection_timeout=30,          # 30 second timeout
            connection_acquisition_timeout=60,  # 60 second acquisition timeout
            liveness_check_timeout=30.0     # Check connection health after 30s idle (seconds)
        )

        # Test connection
        try:
            self.driver.verify_connectivity()
            app.logger.info(f"Connected to Neo4j at {uri}")
        except Exception as e:
            app.logger.error(f"Failed to connect to Neo4j: {e}")
            raise

        # Register cleanup on app shutdown (not per-request)
        atexit.register(self.close)

    def close(self):
        """Close the Neo4j driver connection"""
        if self.driver:
            self.driver.close()
            self.driver = None

    def get_session(self):
        """Get a Neo4j session"""
        if not self.driver:
            raise RuntimeError("Neo4j driver not initialized. Call init_app first.")
        return self.driver.session()

    def _convert_neo4j_types(self, data):
        """Convert Neo4j types to JSON-serializable Python types"""
        if isinstance(data, dict):
            return {key: self._convert_neo4j_types(value) for key, value in data.items()}
        elif isinstance(data, list):
            return [self._convert_neo4j_types(item) for item in data]
        elif hasattr(data, 'iso_format'):  # Neo4j DateTime, Date, Time
            return data.iso_format()
        else:
            return data

    def execute_query(self, query, parameters=None):
        """
        Execute a read query and return results

        Args:
            query: Cypher query string
            parameters: Dictionary of parameters for the query

        Returns:
            List of records with Neo4j types converted to JSON-serializable types
        """
        def _execute_read(tx):
            result = tx.run(query, parameters or {})
            records = [record.data() for record in result]
            return [self._convert_neo4j_types(record) for record in records]

        with self.get_session() as session:
            return session.execute_read(_execute_read)

    def execute_write(self, query, parameters=None):
        """
        Execute a write transaction

        Args:
            query: Cypher query string
            parameters: Dictionary of parameters for the query

        Returns:
            List of records with Neo4j types converted to JSON-serializable types
        """
        def _execute_write(tx):
            result = tx.run(query, parameters or {})
            records = [record.data() for record in result]
            return [self._convert_neo4j_types(record) for record in records]

        with self.get_session() as session:
            return session.execute_write(_execute_write)

# Global Neo4j connection instance
neo4j_db = Neo4jConnection()
