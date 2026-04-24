FROM node:24

WORKDIR /service/
COPY package.json package-lock.json ./
RUN npm ci
ADD https://raw.githubusercontent.com/articulate/docker-consul-template-bootstrap/master/wait-for-it.sh /service/wait-for-it.sh
RUN chmod a+rx /service/wait-for-it.sh

EXPOSE 5001

CMD npm run start:cold
