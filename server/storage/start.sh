#!/bin/sh
# Starts SeaweedFS with its S3 api on 8333.
# The services log in with AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY from .env.dev,
# and anyone can read from the bucket (videos and thumbnails are public, like on CloudFront).
cat > /tmp/s3.json <<EOF
{
  "identities": [
    {
      "name": "vortex",
      "credentials": [{ "accessKey": "$AWS_ACCESS_KEY_ID", "secretKey": "$AWS_SECRET_ACCESS_KEY" }],
      "actions": ["Admin", "Read", "Write", "List", "Tagging"]
    },
    {
      "name": "anonymous",
      "actions": ["Read:newtube-videos"]
    }
  ]
}
EOF

exec weed server -dir=/data -ip.bind=0.0.0.0 -master.volumeSizeLimitMB=1024 -volume.max=100 \
  -s3 -s3.port=8333 -s3.config=/tmp/s3.json
