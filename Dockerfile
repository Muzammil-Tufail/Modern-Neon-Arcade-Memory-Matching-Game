FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/
COPY gameStyle.css /usr/share/nginx/html/
COPY gameScript.js /usr/share/nginx/html/
COPY Images/ /usr/share/nginx/html/Images/
COPY fonts/ /usr/share/nginx/html/fonts/
EXPOSE 80
