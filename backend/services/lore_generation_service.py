"""
Lore Generation Service - AI-powered story generation using OpenAI

Generates structured lore data in the format expected by the demo API:
{
  "story_name": "string",
  "story_description": "string",
  "characters": [...],
  "locations": [...],
  "items": [...],
  "organizations": [...],
  "moments": [...],
  "relationships": [...]
}

Uses OpenAI's JSON mode to ensure valid, schema-compliant output.
"""

import os
import json
from typing import Dict, Any, Optional
from openai import OpenAI


class LoreGenerationService:
    """
    Service for generating story lore using OpenAI's GPT models.
    """

    # Hardcoded entity counts for consistent output
    # Reduced from 10 to 5 moments for faster generation (under 30s timeout)
    ENTITY_COUNTS = {
        'characters': 3,
        'locations': 3,
        'items': 3,
        'organizations': 3,
        'moments': 5  # Reduced from 10 for faster response
    }

    def __init__(self):
        """Initialize OpenAI client with API key from environment"""
        api_key = os.getenv('OPENAI_API_KEY')
        if not api_key:
            raise ValueError("OPENAI_API_KEY environment variable is not set")

        self.client = OpenAI(api_key=api_key)
        self.model = "gpt-3.5-turbo"  # Cost-effective and reliable

    def _build_system_prompt(self) -> str:
        """Build the system prompt that defines the JSON schema and requirements"""
        return """You are a creative writing assistant that generates structured story data.

You must return ONLY valid JSON matching this exact schema:

{
  "story_name": "string - The name of the story/universe",
  "story_description": "string - A brief description (1-2 sentences)",
  "characters": [
    {
      "name": "string - Character name",
      "description": "string - Character description (2-3 sentences)"
    }
  ],
  "locations": [
    {
      "name": "string - Location name",
      "description": "string - Location description (2-3 sentences)",
      "attributes": {
        "type": "string - Location type (city, forest, etc.)",
        "significance": "string - Why this location matters"
      }
    }
  ],
  "items": [
    {
      "name": "string - Item name",
      "description": "string - Item description (2-3 sentences)",
      "attributes": {
        "type": "string - Item type (weapon, artifact, etc.)",
        "power": "string - What makes this item special"
      }
    }
  ],
  "organizations": [
    {
      "name": "string - Organization name",
      "description": "string - Organization description (2-3 sentences)",
      "attributes": {
        "type": "string - Organization type (guild, army, etc.)",
        "alignment": "string - Good, evil, neutral, etc."
      }
    }
  ],
  "moments": [
    {
      "title": "string - Moment title",
      "summary": "string - Brief summary (1 sentence)",
      "content": "string - Detailed narrative (2-3 paragraphs)",
      "timestamp": "string - When this occurred in the story timeline"
    }
  ],
  "relationships": [
    {
      "source_entity": "string - Name of source entity (must match a name from above)",
      "source_type": "string - character, location, item, organization, or moment",
      "target_entity": "string - Name of target entity (must match a name from above)",
      "target_type": "string - character, location, item, organization, or moment",
      "relationship_type": "string - EXISTS_IN, LOCATED_AT, OWNS, MEMBER_OF, etc.",
      "properties": {}
    }
  ]
}

REQUIREMENTS:
- Generate EXACTLY 3 characters, 3 locations, 3 items, 3 organizations, and 5 moments
- Each moment should be 2-3 paragraphs of narrative content
- Create relationships connecting entities to moments (using EXISTS_IN primarily)
- Ensure all relationship source_entity and target_entity names match exactly with entity names defined above
- Make the content rich, detailed, and immersive
- Use the story universe provided by the user to create coherent, lore-accurate content"""

    def _build_user_prompt(self, story_description: str) -> str:
        """Build the user prompt based on their input"""
        return f"""Generate structured lore data for the following story:

{story_description}

Create exactly:
- 3 iconic characters
- 3 important locations
- 3 significant items
- 3 key organizations
- 5 compelling moments (narrative chapters/scenes)

Make sure to create relationships connecting characters, locations, items, and organizations to the moments where they appear."""

    def generate_lore(self, story_description: str) -> Dict[str, Any]:
        """
        Generate lore data using OpenAI based on user's story description.

        Args:
            story_description: Natural language description of the story universe

        Returns:
            Dict containing structured lore data matching demo API schema

        Raises:
            ValueError: If API key is missing or story_description is invalid
            Exception: If OpenAI API call fails or returns invalid JSON
        """
        if not story_description or len(story_description.strip()) < 10:
            raise ValueError("Story description must be at least 10 characters")

        try:
            # Make API call with JSON mode
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": self._build_system_prompt()
                    },
                    {
                        "role": "user",
                        "content": self._build_user_prompt(story_description)
                    }
                ],
                response_format={"type": "json_object"},  # Ensures valid JSON output
                temperature=0.8,  # Creative but not too random
                max_tokens=2500,  # Reduced from 4000 for faster generation
                store=True        # Enable logging in OpenAI dashboard
            )

            # Extract and parse the JSON response
            content = response.choices[0].message.content
            lore_data = json.loads(content)

            # Validate the structure
            self._validate_lore_data(lore_data)

            return lore_data

        except json.JSONDecodeError as e:
            raise Exception(f"Failed to parse OpenAI response as JSON: {str(e)}")
        except Exception as e:
            raise Exception(f"Failed to generate lore: {str(e)}")

    def _validate_lore_data(self, data: Dict[str, Any]) -> None:
        """
        Validate that generated lore data matches expected schema.

        Raises:
            ValueError: If data doesn't match schema
        """
        required_fields = [
            'story_name',
            'story_description',
            'characters',
            'locations',
            'items',
            'organizations',
            'moments',
            'relationships'
        ]

        for field in required_fields:
            if field not in data:
                raise ValueError(f"Missing required field: {field}")

        # Validate entity counts
        if len(data['characters']) != self.ENTITY_COUNTS['characters']:
            raise ValueError(f"Expected {self.ENTITY_COUNTS['characters']} characters, got {len(data['characters'])}")

        if len(data['locations']) != self.ENTITY_COUNTS['locations']:
            raise ValueError(f"Expected {self.ENTITY_COUNTS['locations']} locations, got {len(data['locations'])}")

        if len(data['items']) != self.ENTITY_COUNTS['items']:
            raise ValueError(f"Expected {self.ENTITY_COUNTS['items']} items, got {len(data['items'])}")

        if len(data['organizations']) != self.ENTITY_COUNTS['organizations']:
            raise ValueError(f"Expected {self.ENTITY_COUNTS['organizations']} organizations, got {len(data['organizations'])}")

        if len(data['moments']) != self.ENTITY_COUNTS['moments']:
            raise ValueError(f"Expected {self.ENTITY_COUNTS['moments']} moments, got {len(data['moments'])}")

        # Validate that each entity has required fields
        for character in data['characters']:
            if 'name' not in character or 'description' not in character:
                raise ValueError("Character missing required fields (name, description)")

        for location in data['locations']:
            if 'name' not in location or 'description' not in location:
                raise ValueError("Location missing required fields (name, description)")

        for item in data['items']:
            if 'name' not in item or 'description' not in item:
                raise ValueError("Item missing required fields (name, description)")

        for org in data['organizations']:
            if 'name' not in org or 'description' not in org:
                raise ValueError("Organization missing required fields (name, description)")

        for moment in data['moments']:
            if 'title' not in moment or 'content' not in moment:
                raise ValueError("Moment missing required fields (title, content)")
