# Use the official lightweight Nginx image
FROM nginx:alpine

# Copy the static website files to the Nginx html directory
COPY . /usr/share/nginx/html/

# Expose the port Cloud Run uses
EXPOSE 8080

# Configure Nginx to use the PORT environment variable provided by Cloud Run
CMD sed -i -e 's/80/'"$PORT"'/g' /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'
