import index from "./index.html";

const port = Number(process.env.PORT ?? 3000);

const server = Bun.serve({
  port,
  development: true,
  routes: {
    "/": index,
  },
});

console.log(`JETMAN 试飞中: ${server.url}`);
