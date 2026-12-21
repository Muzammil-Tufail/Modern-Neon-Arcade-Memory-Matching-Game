FROM nginx:alpine

LABEL maintainer="DevOps Project"
LABEL description="Modern Neon Arcade Memory Matching Game"

COPY index.html /usr/share/nginx/html/
COPY gameStyle.css /usr/share/nginx/html/
COPY gameScript.js /usr/share/nginx/html/
COPY Images/ /usr/share/nginx/html/Images/
COPY fonts/ /usr/share/nginx/html/fonts/

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

COPY nginx.conf /etc/nginx/conf.d/default.conf
