import asyncio
async def main():
    reader, writer = await asyncio.open_connection(
        "127.0.0.1",
        8888
    )
    try:
        while True:
            message = await asyncio.to_thread(
                input,
                "введиет сообщение: "
            )
            if message == "exit":
                break
            
            writer.write((message + "\n").encode("utf-8"))
            await writer.drain()

            data = await reader.readline()

            if not data:
                break

            print(data.decode("utf-8").strip())
    except Exception as e:
        print(f"Ошибка: {e}")
    finally:
        writer.close()
        await writer.wait_closed()

asyncio.run(main())