import asyncio

async def receive(reader):
    while True:
        data = await reader.readline()
        if not data:
            break

        print("\n" + data.decode().strip())

async def main():
    reader, writer = await asyncio.open_connection(
        "127.0.0.1", 8888
    )

    name = await asyncio.to_thread(input, "Введите имя: ")

    task = asyncio.create_task(receive(reader))

    try:
        while True:
            food = await asyncio.to_thread(
                input, "Введите заказ: "
            )

            if food == "exit":
                break

            order = f"{name} - {food}"

            writer.write((order + "\n").encode())
            await writer.drain()

    finally:
        task.cancel()
        writer.close()
        await writer.wait_closed()

asyncio.run(main())