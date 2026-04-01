import sys
sys.path.insert(0, 'c:\\code\\brag-document\\backend')

import os
os.environ['CLERK_BYPASS_AUTH'] = 'true'
os.environ['FLASK_ENV'] = 'development'

from app.utils.auth import verify_clerk_token
try:
    result = verify_clerk_token('dev_token_123')
    print('Result:', result)
except Exception as e:
    print('Error:', type(e).__name__, str(e))
