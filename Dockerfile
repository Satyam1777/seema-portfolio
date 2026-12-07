FROM nginx:alpine
COPY seema-portfolio/ /usr/share/nginx/html/
EXPOSE 80
