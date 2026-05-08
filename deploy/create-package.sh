#!/bin/bash
# ============================================================
# NEXVO - Create Deployment Package
# Creates a clean zip file ready for Hostinger VPS upload
# ============================================================

set -e

PROJECT_DIR="/home/z/my-project"
OUTPUT_NAME="nexvo-deploy-$(date +%Y%m%d-%H%M%S)"
TEMP_DIR="/tmp/$OUTPUT_NAME"

echo "Creating NEXVO deployment package..."

# Create temp directory
rm -rf "$TEMP_DIR"
mkdir -p "$TEMP_DIR/nexvo"

# Copy project files (exclude unnecessary stuff)
cd "$PROJECT_DIR"
rsync -av \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude 'agent-ctx' \
  --exclude 'download' \
  --exclude '.git' \
  --exclude '.z-ai-config' \
  --exclude '.claude' \
  --exclude 'dev.log' \
  --exclude 'server.log' \
  --exclude '*.log' \
  --exclude 'test' \
  --exclude 'prompt' \
  --exclude 'local-*' \
  --exclude 'bun.lock' \
  --exclude 'Caddyfile' \
  --exclude 'daemon.sh' \
  --exclude 'run-server.sh' \
  --exclude 'start.sh' \
  --exclude 'server.sh' \
  --exclude 'skills' \
  --exclude 'worklog.md' \
  ./ "$TEMP_DIR/nexvo/"

# Create the zip
cd /tmp
zip -r "$OUTPUT_NAME.zip" "$OUTPUT_NAME/" -q

# Move to project deploy folder
mv "/tmp/$OUTPUT_NAME.zip" "$PROJECT_DIR/deploy/"

# Cleanup
rm -rf "$TEMP_DIR"

echo ""
echo "✅ Deployment package created!"
echo "   File: $PROJECT_DIR/deploy/$OUTPUT_NAME.zip"
echo ""
echo "Next steps:"
echo "1. Upload the zip to your VPS: scp deploy/$OUTPUT_NAME.zip root@IP_VPS:/home/nexvo/"
echo "2. On VPS: cd /home/nexvo && unzip $OUTPUT_NAME.zip && mv nexvo-deploy-*/nexvo ./nexvo"
echo "3. Follow deploy/DEPLOYMENT-GUIDE.md"
