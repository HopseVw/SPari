import asyncio
import random

lock = asyncio.Lock()
semaphore = asyncio.Semaphore(2)
queue = asyncio.Queue()

async def cook():
    while True:
        order, writer = await queue.get()

        try:
            async with semaphore:
                print(f"Готовлю: {order}")
                await asyncio.sleep(random.randint(2, 5))
                print(f"Приготовил: {order}")

                async with lock:
                    print(f"Передал на выдачу: {order}")
                    writer.write(f"Заказ готов: {order}\n".encode())
                    await writer.drain()
        except ConnectionError:
            print("Клиент отключился")
        finally:
            queue.task_done()

async def handle_client(reader, writer):
    try:
        while True:
            data = await reader.readline()
            if not data:
                break

            order = data.decode().strip()
            await queue.put((order, writer))
            print(f"Принял заказ: {order}")
    finally:
        writer.close()
        await writer.wait_closed()

async def main():
    for _ in range(5):
        asyncio.create_task(cook())

    server = await asyncio.start_server(
        handle_client, "127.0.0.1", 8888
    )

    print("Макдоналдс открыт!")

    async with server:
        await server.serve_forever()

asyncio.run(main()) 