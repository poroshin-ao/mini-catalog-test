FROM php:8.2-fpm-alpine

WORKDIR /var/www/html

COPY . .

RUN mkdir -p /var/www/html/api \
 && chown -R www-data:www-data /var/www/html/api \
 && chmod -R 775 /var/www/html/api

USER www-data

CMD ["php-fpm"]