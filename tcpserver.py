import asyncio

async def handle_client(reader, writer):
    adress = writer.get_extra_info(("peername"))
    print(f"подключился клиент {adress}")

    try:
        while True:
            data = await reader.readline()
            if not data:
                break

            message = data.decode("utf-8").strip()
            print(f"{adress}:{message}")
            responce = f"Сервер получил: {message}\n"
            writer.write(responce.encode("utf-8"))
            await writer.drain()
    finally:
        writer.close()
        await writer.wait_closed()
        print(f"клиент отключился {adress}")

# для запуска всего нам нужна главная асинх функция майн чтобы все запускать
async def main():
    server = await asyncio.start_server(
        handle_client,
        "127.0.0.1",
        8888
    )
    print("Сервер запущен на порту 8888")

    async with server:
        await server.serve_forever()

asyncio.run(main())


# handle_client() - обраюатывает отдельное подключение на человека
# writer - Объект для чтения данных
# rider - Объект для записи данных
# await reader.readline() - Ожидание строки от клиента(данные)
# writer.write() - Передача данных или буферу отправки
# await writer.drain() - Ожидание освобождения буфера при необходимости
# .encode() - Преобразует строку в байты
# .decode() - преобразует байты в строку
# writer.close() - Инициация закрытия соединения (обязательная)
# await writer.wait_closed() - Ожидание закрытия соединения 
# server_forever() - Поддерожка работы сервера
# 
# Каждый полуичвшийся клиент полчает отдельную задачу обработки соединения
# Когда первый клиент ниче не отправляет его обработчик ожидает на строке
# data = await reader.readline()
# Но второй третий и тд клиенты продолжают при этом работать
# Именно так создаются все асинхронные чаты игровые сервера сетевые приложения
# и внутренняя асинх микро сервисы




# Задание: написать программу с сетевухой, asyncio и Lock, Mutex, Semaphore и Queue